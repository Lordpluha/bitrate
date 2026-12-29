import { readdir, rm } from 'node:fs/promises'
import { extname, join } from 'node:path'
import type { AppConfig } from '@common/config'
import { PrismaService } from '@infra/prisma/prisma.service'
import {
  AUDIO_PROCESSING_DEAD_LETTER_QUEUE,
  AUDIO_PROCESSING_QUEUE,
  type ConvertAudioJob,
  parseConvertAudioJob,
  type UnrecognisedAudioJob,
} from '@infra/queues/audio-processing.queue'
import {
  RELEASE_PUBLISHING_JOB_OPTIONS,
  RELEASE_PUBLISHING_JOBS,
  RELEASE_PUBLISHING_QUEUE,
  type ReleaseTrackSettledJob,
} from '@infra/queues/release-publishing.queue'
import { STORAGE_SERVICE } from '@infra/storage/storage.constants'
import type { StorageService } from '@infra/storage/storage.types'
import { NotificationsProducer } from '@modules/notifications'
import { InjectQueue, OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq'
import { Inject, Logger, type OnModuleInit } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { TrackProcessingStep, TrackProcessingTrigger } from '@prisma/client'
import * as Sentry from '@sentry/nestjs'
import type { Job, Queue } from 'bullmq'
import { downloadObjectToFile } from '../shared/audio-master'
import {
  createJobScratchDir,
  getJobScratchBase,
  removeStaleScratchDirs,
} from '../shared/audio-scratch'
import { generationDeletePrefix, getAudioGenerationRoot } from '../shared/audio-storage-keys'
import { StaleAudioJobError } from './audio-artifact.types'
import { type ConversionStepContext, runConversionPhases } from './audio-processing.phases'
import { isAudioProcessingWorkerAutorunEnabled } from './audio-processing.worker-autorun'
import { ProcessingAttemptRecorder } from './processing-attempt.recorder'
import { classifyProcessingError, errorMessageOf } from './processing-log/classify'
import { PROCESSING_LOG_LIMITS } from './processing-log/limits'
import { processingLogSuffix } from './processing-log/log-context'
import { redactProcessingText } from './processing-log/redact'

/** Facts one claimed conversion attempt carries through its steps. */
type ConversionRun = {
  job: Job<ConvertAudioJob>
  data: ConvertAudioJob
  jobId: string
  attempt: number
  maxAttempts: number
  trigger: TrackProcessingTrigger
  /** The job's owner-only scratch directory. */
  temporaryRoot: string
}

/** Identifies the final attempt in a permanent-failure report. */
type PermanentFailureContext = {
  jobId: string
  attempt: number
  failedStep: TrackProcessingStep | null | undefined
}

/** BullMQ worker that converts uploaded masters into playable renditions. */
@Processor(AUDIO_PROCESSING_QUEUE, {
  concurrency: 2,
  lockDuration: 600_000,
  stalledInterval: 30_000,
  maxStalledCount: 2,
  autorun: isAudioProcessingWorkerAutorunEnabled(),
})
export class AudioProcessingConsumer extends WorkerHost implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE)
    private readonly storage: StorageService,
    @InjectQueue(AUDIO_PROCESSING_DEAD_LETTER_QUEUE)
    private readonly deadLetterQueue: Queue<ConvertAudioJob | UnrecognisedAudioJob>,
    private readonly recorder: ProcessingAttemptRecorder,
    private readonly notifications: NotificationsProducer,
    @InjectQueue(RELEASE_PUBLISHING_QUEUE)
    private readonly releasePublishing: Queue<ReleaseTrackSettledJob>,
    private readonly config: ConfigService<AppConfig>,
  ) {
    super()
  }

  private readonly logger = new Logger(AudioProcessingConsumer.name, { timestamp: true })

  /** Encrypts new generations when set (ADR-0077); read per job so tests can vary it. */
  private get keyEncryptionKey(): string | undefined {
    return this.config.get('PLAYBACK_KEY_ENCRYPTION_KEY')
  }

  /**
   * Removes scratch directories a crashed run left behind. Only a process that actually
   * consumes jobs does this, so an API with the consumer disabled never touches another
   * process's scratch space.
   */
  async onModuleInit() {
    if (!isAudioProcessingWorkerAutorunEnabled()) return
    try {
      await removeStaleScratchDirs(getJobScratchBase())
    } catch (error) {
      this.logger.error(
        'Unable to remove stale audio scratch directories',
        error instanceof Error ? error.stack : undefined,
      )
    }
  }

  /**
   * Claims one conversion job for this worker.
   *
   * The claim is a conditional write rather than a read: it succeeds only while
   * this job's source is still the track's source, so a superseded job stops
   * before spending any CPU.
   */
  private async claimJob(job: Job, data: ConvertAudioJob) {
    const { trackId, sourceFileName } = data
    /** A re-encryption keeps the track published: it claims a READY track and only counts (#744). */
    const started = data.keepPublished
      ? await this.prisma.track.updateMany({
          where: {
            id: trackId,
            audioUrl: sourceFileName,
            processingStatus: 'READY',
            deletedAt: null,
          },
          data: { processingAttempts: { increment: 1 } },
        })
      : await this.prisma.track.updateMany({
          where: { id: trackId, audioUrl: sourceFileName },
          data: {
            processingStatus: 'PROCESSING',
            processingError: null,
            processingAttempts: { increment: 1 },
            processingStartedAt: new Date(),
            processingFinishedAt: null,
          },
        })

    if (started.count === 1) return true
    this.logger.warn(`Skipping superseded audio conversion job ${job.id} for track ${trackId}`)
    return false
  }

  /** Reports whether this job's source is still the track's current source. */
  private async isStillCurrent(data: ConvertAudioJob) {
    const matching = await this.prisma.track.count({
      where: { id: data.trackId, audioUrl: data.sourceFileName },
    })
    return matching > 0
  }

  /** Converts one claimed upload, recording the attempt either way. */
  async process(job: Job) {
    if (job.name !== 'convert-audio') return

    const parsed = parseConvertAudioJob(job.data)
    if (!parsed.success) {
      await this.rejectUnrecognisedJob(job, parsed.reason)
      return
    }
    const data = parsed.data
    if (!(await this.claimJob(job, data))) return

    const run = await this.startRun(job as Job<ConvertAudioJob>, data)
    const ctx: ConversionStepContext = { step: 'PREPARE_TEMP' }

    try {
      await this.convert(run, ctx)
    } catch (error) {
      if (error instanceof StaleAudioJobError) {
        await this.discardStaleGeneration(run, ctx)
        return
      }
      await this.recordAttemptFailure(run, ctx, error)
      throw error
    } finally {
      await this.removeScratchDir(run)
    }
  }

  /** Prepares the job's scratch directory and opens its attempt row. */
  private async startRun(job: Job<ConvertAudioJob>, data: ConvertAudioJob): Promise<ConversionRun> {
    const { trackId, sourceFileName } = data
    const jobId = String(job.id)
    const attempt = job.attemptsMade + 1
    const maxAttempts = job.opts.attempts ?? 1
    const trigger = data.trigger ?? 'UPLOAD'

    const scratchBase = getJobScratchBase()
    await this.cleanupOrphanedTemporaryDirs(scratchBase, trackId, jobId)
    // An unpredictable, owner-only directory; every path below derives from it.
    const temporaryRoot = await createJobScratchDir(scratchBase, `${trackId}-${jobId}-${attempt}-`)

    await this.recorder.start({
      trackId,
      sourceFileName,
      jobId,
      attempt,
      maxAttempts,
      trigger,
      input: data.input,
    })

    return { job, data, jobId, attempt, maxAttempts, trigger, temporaryRoot }
  }

  /** Fetches the master, runs the conversion phases and publishes the result. */
  private async convert(run: ConversionRun, ctx: ConversionStepContext) {
    const { job, data, jobId, attempt, temporaryRoot } = run
    const { trackId, sourceFileName, masterKey } = data
    const inputPath = join(temporaryRoot, `source${extname(sourceFileName)}`)

    await downloadObjectToFile(this.storage, masterKey, inputPath)

    const outcome = await runConversionPhases(ctx, {
      job,
      inputPath,
      temporaryRoot,
      storage: this.storage,
      prisma: this.prisma,
      recorder: this.recorder,
      trackId,
      sourceFileName,
      jobId,
      attempt,
      isStillCurrent: () => this.isStillCurrent(data),
      ...(this.keyEncryptionKey ? { keyEncryptionKey: this.keyEncryptionKey } : {}),
      ...(data.generation ? { generation: data.generation } : {}),
      ...(data.keepPublished ? { keepPublished: true } : {}),
    })

    if (outcome === 'SUPERSEDED') {
      this.logger.warn(
        `Discarded superseded audio generation from job ${job.id} ${processingLogSuffix({ trackId, jobId, attempt, step: ctx.step })}`,
      )
      return
    }

    await this.recorder.succeed({ trackId, jobId, attempt })
    this.logger.log(
      `Audio conversion + storage upload completed for track ${trackId}, job ${job.id}`,
    )
    /** A re-encryption republishes a published track: no release step, no new announcement. */
    if (data.keepPublished) return
    if (await this.belongsToRelease(trackId)) await this.reportReleaseTrackSettled(trackId)
    else if (run.trigger === 'UPLOAD') await this.notifyTrackPublished(trackId)
  }

  /** Delete prefix of the generation folder this job writes, salted for a re-encryption (#744). */
  private generationPrefixOf(data: ConvertAudioJob) {
    return generationDeletePrefix(
      getAudioGenerationRoot(data.trackId, data.sourceFileName, data.generation),
    )
  }

  /** A track created by publishing a release; the release announces itself once, not per track. */
  private async belongsToRelease(trackId: string) {
    const link = await this.prisma.releaseTrack.findFirst({
      where: { trackId },
      select: { releaseId: true },
    })
    return !!link
  }

  /**
   * Lets the API decide whether the track's release is now complete. Throws when the event
   * cannot be queued, so BullMQ retries rather than leaving the release publishing forever.
   */
  private async reportReleaseTrackSettled(trackId: string) {
    await this.releasePublishing.add(
      RELEASE_PUBLISHING_JOBS.TRACK_SETTLED,
      { trackId },
      { ...RELEASE_PUBLISHING_JOB_OPTIONS, jobId: `track-settled-${trackId}-${Date.now()}` },
    )
  }

  /** A first upload is a new release for the artist's followers; best effort, never fails the job. */
  private async notifyTrackPublished(trackId: string) {
    try {
      await this.notifications.trackPublished(this.prisma, { trackId })
    } catch (error) {
      this.logger.warn(
        `Could not record the release notification for track ${trackId}: ${errorMessageOf(error)}`,
      )
    }
  }

  /** Drops the generation a superseded job wrote and closes its attempt as superseded. */
  private async discardStaleGeneration(run: ConversionRun, ctx: ConversionStepContext) {
    const { job, data, jobId, attempt } = run
    await this.storage.deletePrefix(this.generationPrefixOf(data))
    await this.recorder.supersede({ trackId: data.trackId, jobId, attempt, step: ctx.step })
    this.logger.warn(`Discarded superseded audio generation from job ${job.id}`)
  }

  /** Records a failed attempt on its attempt row and on the track. */
  private async recordAttemptFailure(
    run: ConversionRun,
    ctx: ConversionStepContext,
    error: unknown,
  ) {
    const { data, jobId, attempt, maxAttempts } = run
    await this.recorder.fail({
      trackId: data.trackId,
      jobId,
      attempt,
      step: ctx.step,
      stepDetail: ctx.stepDetail,
      error,
      willRetry: attempt < maxAttempts,
    })
    await this.markAttemptFailed(
      data,
      redactProcessingText(errorMessageOf(error), {
        keep: 'head',
        maxBytes: PROCESSING_LOG_LIMITS.errorMessage,
      }),
    )
  }

  /** Removes the job's scratch directory; a cleanup failure is logged, never thrown. */
  private async removeScratchDir(run: ConversionRun) {
    const { job, data, jobId, attempt, temporaryRoot } = run
    try {
      await rm(temporaryRoot, { recursive: true, force: true })
    } catch (cleanupError) {
      this.logger.error(
        `Failed to clean up temporary directory for job ${job.id} ${processingLogSuffix({ trackId: data.trackId, jobId, attempt, step: 'CLEANUP' })}`,
        cleanupError instanceof Error ? cleanupError.stack : undefined,
      )
    }
  }

  /**
   * Once BullMQ has failed the job for good: marks the track FAILED and dead-letters the job.
   *
   * "For good" is `finishedOn`, which BullMQ sets only when it moves the job to the failed set
   * with no retry to follow -- not `attemptsMade >= attempts`. A job that stalled past
   * `maxStalledCount` (its process was killed mid-transcode three times, e.g. by deploys) is
   * failed as unrecoverable after a single counted attempt; the attempt count missed it, and
   * the track stayed PROCESSING forever.
   *
   * Never rejects: Nest binds this as a bare event listener, so a thrown database or Redis
   * error would be an unhandled rejection that nothing retries. It is reported instead, and
   * the stuck-track sweep fails the track later if this left it PROCESSING.
   */
  @OnWorkerEvent('failed')
  async onFailed(job: Job<ConvertAudioJob> | undefined, error: Error) {
    if (job?.name !== 'convert-audio') return
    if (!job.finishedOn) return

    try {
      await this.settlePermanentFailure(job, error)
    } catch (settleError) {
      const message = `Could not settle permanently failed job ${job.id} for track ${job.data.trackId}`
      this.logger.error(message, settleError instanceof Error ? settleError.stack : undefined)
      Sentry.captureException(settleError, {
        tags: { trackId: job.data.trackId, jobId: String(job.id) },
        fingerprint: ['audio-processing', 'SETTLE_FAILED'],
      })
    }
  }

  /** Marks the track FAILED, dead-letters the job and settles its release, in that order. */
  private async settlePermanentFailure(job: Job<ConvertAudioJob>, error: Error) {
    const jobId = String(job.id)
    const attempt = job.attemptsMade
    const deadLetterJobId = `failed-${jobId}-${job.attemptsMade}`

    /** A failed re-encryption leaves the track READY and playable from its current files. */
    if (!(job.data.keepPublished || (await this.markTrackFailed(job.data, error)))) return
    await this.removeFailedGeneration(job.data)

    await this.deadLetterQueue.add('convert-audio-failed', job.data, {
      jobId: deadLetterJobId,
      removeOnComplete: 500,
      removeOnFail: 1_000,
    })

    const failedStep = await this.recorder.finalize({
      trackId: job.data.trackId,
      sourceFileName: job.data.sourceFileName,
      jobId,
      attempt,
      deadLetterJobId,
      error,
    })

    this.reportPermanentFailure(job.data, { jobId, attempt, failedStep }, error)
    if (!job.data.keepPublished && (await this.belongsToRelease(job.data.trackId))) {
      await this.reportReleaseTrackSettled(job.data.trackId)
    }
  }

  /** Marks the track FAILED while this job's source is still current; false once superseded. */
  private async markTrackFailed(data: ConvertAudioJob, error: Error) {
    const failed = await this.prisma.track.updateMany({
      where: { id: data.trackId, audioUrl: data.sourceFileName },
      data: {
        processingStatus: 'FAILED',
        processingError: redactProcessingText(error.message, {
          keep: 'head',
          maxBytes: PROCESSING_LOG_LIMITS.errorMessage,
        }),
        processingFinishedAt: new Date(),
      },
    })
    return failed.count === 1
  }

  /** Deletes a permanently failed job's partial generation; a failure is only logged. */
  private async removeFailedGeneration(data: ConvertAudioJob) {
    try {
      await this.storage.deletePrefix(this.generationPrefixOf(data))
    } catch (cleanupError) {
      this.logger.error(
        `Unable to clean failed audio generation for track ${data.trackId}`,
        cleanupError instanceof Error ? cleanupError.stack : undefined,
      )
    }
  }

  /** Sends a permanent failure to Sentry and the log, grouped by error code and step. */
  private reportPermanentFailure(
    data: ConvertAudioJob,
    { jobId, attempt, failedStep }: PermanentFailureContext,
    error: Error,
  ) {
    const classified = classifyProcessingError(error)
    Sentry.captureException(error, {
      tags: {
        trackId: data.trackId,
        jobId,
        step: failedStep ?? 'unknown',
        errorCode: classified.code,
        trigger: data.trigger ?? 'UPLOAD',
      },
      fingerprint: ['audio-processing', classified.code, failedStep ?? 'unknown'],
    })

    this.logger.error(
      `Audio conversion permanently failed for track ${data.trackId} ${processingLogSuffix({ trackId: data.trackId, jobId, attempt, errorCode: classified.code })}`,
      error.stack,
    )
  }

  /** Closes a stalled job's RUNNING attempt row. */
  @OnWorkerEvent('stalled')
  async onStalled(jobId: string) {
    this.logger.warn(`Audio conversion job ${jobId} stalled and will be recovered by BullMQ`)
    await this.recorder.markStalledByJob(jobId)
  }

  /**
   * Moves a payload this consumer cannot interpret to the dead-letter queue, recording why.
   * The job then completes instead of throwing, so BullMQ never retries it.
   */
  private async rejectUnrecognisedJob(job: Job, reason: string) {
    this.logger.error(`Unrecognised audio conversion payload in job ${job.id}: ${reason}`)
    await this.deadLetterQueue.add(
      'convert-audio-unrecognised',
      { reason, originalJobId: job.id, payload: job.data },
      { jobId: `unrecognised-${job.id}`, removeOnComplete: 500, removeOnFail: 1_000 },
    )
  }

  /** Removes temporary directories left behind by earlier attempts of this job. */
  private async cleanupOrphanedTemporaryDirs(
    processingRoot: string,
    trackId: string,
    jobId: string,
  ) {
    try {
      const entries = await readdir(processingRoot)
      const prefix = `${trackId}-${jobId}-`
      await Promise.all(
        entries
          .filter((entry) => entry.startsWith(prefix))
          .map((entry) => rm(join(processingRoot, entry), { recursive: true, force: true })),
      )
    } catch (error) {
      if (!this.isMissingFileError(error)) throw error
    }
  }

  /**
   * Records why one attempt failed, but only while this job's source is still
   * the track's source.
   *
   * The match is part of the write rather than a preceding read: a newer upload
   * can replace `audioUrl` between a read and an update, and a read-then-write
   * would then stamp the stale error onto the newer source.
   */
  private async markAttemptFailed(data: ConvertAudioJob, message: string) {
    /** The track still plays its current files; an error text there would mislead staff. */
    if (data.keepPublished) return
    await this.prisma.track.updateMany({
      where: { id: data.trackId, audioUrl: data.sourceFileName },
      data: { processingError: message },
    })
  }

  private isMissingFileError(error: unknown): error is NodeJS.ErrnoException {
    return error instanceof Error && 'code' in error && error.code === 'ENOENT'
  }
}
