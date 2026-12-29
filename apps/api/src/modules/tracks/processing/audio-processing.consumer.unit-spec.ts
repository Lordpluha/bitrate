import { rm, stat } from 'node:fs/promises'
import { convertAudioToCmaf } from '@bitrate/converter'
import { encryptCmafRenditions } from '@bitrate/converter/cmaf-encrypt'
import { PrismaService } from '@infra/prisma/prisma.service'
import { STORAGE_SERVICE } from '@infra/storage/storage.constants'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { NotificationsProducer } from '@modules/notifications'
import { ConfigService } from '@nestjs/config'
import * as Sentry from '@sentry/nestjs'
import {
  makeProcessingAttemptRecorderMock,
  type PrismaMock,
  prismaMock,
  resetPrismaMock,
  untypedSpy,
} from '@test/mocks'
import { unwrapContentKey } from '../encryption/unwrap-content-key'
import { downloadObjectToFile } from '../shared/audio-master'
import { removeStaleScratchDirs } from '../shared/audio-scratch'
import {
  buildJob,
  cmafResult,
  encryptedCmafResult,
  jobData,
} from './__tests__/fixtures/audio-processing.fixtures'
import { AudioProcessingConsumer } from './audio-processing.consumer'
import { ProcessingAttemptRecorder } from './processing-attempt.recorder'

jest.mock('@bitrate/converter', () => ({
  convertAudioToCmaf: jest.fn(),
}))

jest.mock('@bitrate/converter/cmaf-encrypt', () => ({
  encryptCmafRenditions: jest.fn(),
}))

/** Builds an object shaped like `@bitrate/converter`'s `FfmpegError`, without importing it. */
type FfmpegErrorOverrides = {
  message: string
  exitCode: number | null
  signal: string | null
  timedOut: boolean
  stderrTail: string
  args: string[]
}

function buildFfmpegError({ message, ...rest }: FfmpegErrorOverrides): Error {
  const error = new Error(message)
  error.name = 'FfmpegError'
  return Object.assign(error, rest)
}

jest.mock('../shared/audio-master', () => ({
  downloadObjectToFile: jest.fn().mockResolvedValue(undefined as never),
}))

jest.mock('../shared/audio-scratch', () => ({
  ...(jest.requireActual('../shared/audio-scratch') as object),
  removeStaleScratchDirs: jest.fn().mockResolvedValue(undefined as never),
  createJobScratchDir: jest
    .fn()
    .mockImplementation((base: unknown, prefix: unknown) =>
      Promise.resolve(`${String(base)}/${String(prefix)}x1y2z3`),
    ),
}))

jest.mock('node:fs', () => ({
  createReadStream: jest.fn().mockReturnValue({ pipe: jest.fn() }),
}))

jest.mock('node:fs/promises', () => ({
  access: jest.fn().mockResolvedValue(undefined as never),
  mkdir: jest.fn().mockResolvedValue(undefined as never),
  readdir: jest.fn().mockResolvedValue(['index.m3u8', 'init_0.mp4', 'segment_00000.m4s'] as never),
  rename: jest.fn().mockResolvedValue(undefined as never),
  rm: jest.fn().mockResolvedValue(undefined as never),
  stat: jest.fn().mockResolvedValue({ size: 2048 } as never),
}))

const convertAudioToCmafMock = convertAudioToCmaf as jest.MockedFunction<typeof convertAudioToCmaf>
const encryptMock = encryptCmafRenditions as jest.MockedFunction<typeof encryptCmafRenditions>

/** A key-encryption key for the specs; real ones come from `PLAYBACK_KEY_ENCRYPTION_KEY`. */
const KEK = 'c'.repeat(64)
const configWith = (kek?: string) => ({ get: () => kek })

const downloadMock = downloadObjectToFile as jest.MockedFunction<typeof downloadObjectToFile>
const removeStaleMock = removeStaleScratchDirs as jest.MockedFunction<typeof removeStaleScratchDirs>
const rmMock = rm as jest.MockedFunction<typeof rm>
const statMock = stat as jest.MockedFunction<typeof stat>

describe('AudioProcessingConsumer', () => {
  it('should expose runtime constructor metadata for Nest dependency injection', () => {
    // The StorageService param is an interface, so it erases to Object at runtime —
    // the actual injection token is asserted separately via self:paramtypes below.
    expect(Reflect.getMetadata('design:paramtypes', AudioProcessingConsumer)).toEqual([
      PrismaService,
      Object,
      Function,
      ProcessingAttemptRecorder,
      NotificationsProducer,
      Function,
      ConfigService,
    ])
    expect(Reflect.getMetadata('self:paramtypes', AudioProcessingConsumer)).toEqual(
      expect.arrayContaining([expect.objectContaining({ index: 1, param: STORAGE_SERVICE })]),
    )
  })

  let consumer: AudioProcessingConsumer
  let prisma: PrismaMock
  const storage = {
    upload: jest.fn().mockResolvedValue('key' as never),
    deletePrefix: jest.fn().mockResolvedValue(undefined as never),
  }
  const deadLetterQueue = {
    add: jest.fn().mockResolvedValue(undefined as never),
  }
  const recorder = makeProcessingAttemptRecorderMock()
  const notifications = { trackPublished: jest.fn().mockResolvedValue(undefined as never) }
  const releasePublishing = { add: jest.fn().mockResolvedValue(undefined as never) }

  beforeEach(() => {
    jest.clearAllMocks()
    resetPrismaMock()
    prisma = prismaMock
    consumer = new AudioProcessingConsumer(
      prisma,
      storage as never,
      deadLetterQueue as never,
      recorder,
      notifications as never,
      releasePublishing as never,
      configWith() as never,
    )
    prisma.track.count.mockResolvedValue(1)
    prisma.track.update.mockResolvedValue({ id: 'track-1' } as never)
    prisma.track.updateMany.mockResolvedValue({ count: 1 } as never)
    prisma.trackFile.upsert.mockResolvedValue({ id: 'tf-1' } as never)
    prisma.$transaction.mockImplementation(async (callback: unknown) => {
      if (typeof callback === 'function') {
        return await (callback as (tx: PrismaMock) => Promise<unknown>)(prisma)
      }
      return []
    })
    statMock.mockResolvedValue({ size: 2048 } as never)
    convertAudioToCmafMock.mockResolvedValue(cmafResult as never)
  })

  it('returns early when job name is not convert-audio', async () => {
    await consumer.process(buildJob('other-job'))

    expect(prisma.track.updateMany).not.toHaveBeenCalled()
  })

  it('skips a stale job when the track points to a newer upload', async () => {
    prisma.track.updateMany.mockResolvedValue({ count: 0 } as never)

    await consumer.process(buildJob('convert-audio', jobData))

    expect(prisma.track.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'track-1', audioUrl: 'track.mp3' } }),
    )
    expect(convertAudioToCmafMock).not.toHaveBeenCalled()
    expect(recorder.start).not.toHaveBeenCalled()
  })

  it('stores only CMAF renditions, publishes them, and marks the track ready atomically', async () => {
    const job = buildJob('convert-audio', jobData)

    await consumer.process(job)
    // Conversion cannot grant or restore catalogue visibility, including after a takedown.
    for (const [write] of prisma.track.updateMany.mock.calls) {
      expect(write.data).not.toHaveProperty('publishedAt')
    }

    expect(convertAudioToCmafMock).toHaveBeenCalledTimes(1)
    const uploadedKeys = storage.upload.mock.calls.map(([key]) => key)
    expect(uploadedKeys).toHaveLength(2)
    for (const key of uploadedKeys) {
      expect(key).toMatch(/^tracks\/track-1\/generations\/[a-f0-9]{16}\/cmaf\/\d+\.m4a$/)
    }
    const storedFormats = prisma.trackFile.upsert.mock.calls.map(
      ([call]) => (call as { create?: { format?: string } }).create?.format,
    )
    expect(storedFormats).toEqual(['cmaf', 'cmaf'])
    expect(prisma.track.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ processingStatus: 'READY' }),
      }),
    )
    expect(job.updateProgress).toHaveBeenLastCalledWith(100)
    expect(rmMock).toHaveBeenCalledWith(expect.stringContaining('track-1-job-1-1'), {
      recursive: true,
      force: true,
    })
    expect(recorder.start).toHaveBeenCalledWith(
      expect.objectContaining({
        trackId: 'track-1',
        jobId: 'job-1',
        attempt: 1,
        trigger: 'UPLOAD',
      }),
    )
    expect(recorder.succeed).toHaveBeenCalledWith({
      trackId: 'track-1',
      jobId: 'job-1',
      attempt: 1,
    })
  })

  it('announces a first upload to the artist followers once it is ready', async () => {
    await consumer.process(buildJob('convert-audio', jobData))

    expect(untypedSpy(notifications.trackPublished)).toHaveBeenCalledWith(prisma, {
      trackId: 'track-1',
    })
  })

  it('does not announce a reprocessed or replaced track again', async () => {
    await consumer.process(buildJob('convert-audio', { ...jobData, trigger: 'REPROCESS' }))
    await consumer.process(buildJob('convert-audio', { ...jobData, trigger: 'REPLACE' }))

    expect(notifications.trackPublished).not.toHaveBeenCalled()
  })

  it('keeps a finished conversion when the release notification cannot be recorded', async () => {
    notifications.trackPublished.mockRejectedValueOnce(new Error('db down') as never)

    await expect(consumer.process(buildJob('convert-audio', jobData))).resolves.toBeUndefined()
    expect(recorder.succeed).toHaveBeenCalled()
  })

  it('encodes CMAF renditions once and stores their byte index', async () => {
    await consumer.process(buildJob('convert-audio', jobData))

    expect(convertAudioToCmafMock).toHaveBeenCalledTimes(1)
    expect(convertAudioToCmafMock).toHaveBeenCalledWith(
      expect.objectContaining({ bitrates: [128, 192] }),
    )

    const cmafUpsert = prisma.trackFile.upsert.mock.calls.find(
      ([call]) => (call as { create?: { format?: string } }).create?.format === 'cmaf',
    )

    expect(cmafUpsert?.[0]).toMatchObject({
      create: expect.objectContaining({
        format: 'cmaf',
        codec: 'mp4a.40.2',
        initRangeStart: 0,
        initRangeEnd: 707,
        url: expect.stringMatching(/^tracks\/track-1\/generations\/[a-f0-9]{16}\/cmaf\/128\.m4a$/),
        fragments: [
          [0, 195_584, 929, 66_238],
          [195_584, 196_608, 67_167, 66_419],
        ],
      }),
    })
  })

  it('stores the fragment timescale and duration on the track it publishes', async () => {
    await consumer.process(buildJob('convert-audio', jobData))

    const published = prisma.track.updateMany.mock.calls
      .map(([call]) => (call as { data?: { processingStatus?: string } }).data)
      .find((data) => data?.processingStatus === 'READY')
    expect(published).toMatchObject({ fragmentTimescale: 48_000, durationTicks: 2_880_000 })
    expect(published).not.toHaveProperty('playbackVersion')
  })

  it('never marks a track ready when renditions are not spliceable', async () => {
    convertAudioToCmafMock.mockRejectedValueOnce(
      new Error('Rendition 192 fragment 3 is 195584:196607, expected 195584:196608') as never,
    )
    const job = buildJob('convert-audio', jobData)

    await expect(consumer.process(job)).rejects.toThrow(/fragment 3/)

    expect(prisma.track.updateMany).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ processingStatus: 'READY' }),
      }),
    )
  })

  it('records the attempt error, cleans temporary files, and rethrows for BullMQ retry', async () => {
    convertAudioToCmafMock.mockRejectedValueOnce(new Error('ffmpeg crashed') as never)
    const job = buildJob('convert-audio', jobData)

    await expect(consumer.process(job)).rejects.toThrow('ffmpeg crashed')

    expect(prisma.track.updateMany).toHaveBeenCalledWith({
      where: { id: 'track-1', audioUrl: 'track.mp3' },
      data: { processingError: 'ffmpeg crashed' },
    })
    expect(deadLetterQueue.add).not.toHaveBeenCalled()
    expect(rmMock).toHaveBeenLastCalledWith(expect.stringContaining('track-1-job-1-1'), {
      recursive: true,
      force: true,
    })
    expect(recorder.fail).toHaveBeenCalledWith(
      expect.objectContaining({
        trackId: 'track-1',
        jobId: 'job-1',
        attempt: 1,
        step: 'CMAF_ENCODE',
        willRetry: true,
      }),
    )
  })

  it('writes a FAILED attempt with step and stderr tail for a retryable FFmpeg failure', async () => {
    const ffmpegError = buildFfmpegError({
      message: 'ffmpeg exited',
      exitCode: 1,
      signal: null,
      timedOut: false,
      stderrTail: 'Invalid data found when processing input',
      args: ['-i', '/tmp/track.mp3'],
    })
    convertAudioToCmafMock.mockRejectedValueOnce(ffmpegError as never)
    const job = buildJob('convert-audio', jobData)

    await expect(consumer.process(job)).rejects.toThrow(ffmpegError)

    expect(recorder.fail).toHaveBeenCalledWith(
      expect.objectContaining({
        step: 'CMAF_ENCODE',
        willRetry: true,
        error: ffmpegError,
      }),
    )
  })

  it('classifies a timed-out FFmpeg run as TIMEOUT', async () => {
    const timeoutError = buildFfmpegError({
      message: 'ffmpeg timed out',
      exitCode: null,
      signal: null,
      timedOut: true,
      stderrTail: '',
      args: ['-i', '/tmp/track.mp3'],
    })
    convertAudioToCmafMock.mockRejectedValueOnce(timeoutError as never)
    const job = buildJob('convert-audio', jobData)

    await expect(consumer.process(job)).rejects.toThrow(timeoutError)

    expect(recorder.fail).toHaveBeenCalledWith(expect.objectContaining({ error: timeoutError }))
  })

  it('removes uploaded immutable objects when a newer source wins before publish', async () => {
    prisma.track.count.mockResolvedValueOnce(1).mockResolvedValueOnce(0)

    await consumer.process(buildJob('convert-audio', jobData))

    expect(storage.deletePrefix).toHaveBeenCalledWith(
      expect.stringMatching(/^tracks\/track-1\/generations\/[a-f0-9]{16}\/$/),
    )
    expect(prisma.trackFile.upsert).not.toHaveBeenCalled()
    expect(prisma.track.updateMany).not.toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ processingStatus: 'READY' }) }),
    )
    expect(recorder.supersede).toHaveBeenCalledWith(
      expect.objectContaining({ trackId: 'track-1', jobId: 'job-1', attempt: 1 }),
    )
  })

  it('uses a conditional publish so a source changed during the transaction cannot become ready', async () => {
    prisma.track.updateMany
      .mockResolvedValueOnce({ count: 1 } as never)
      .mockResolvedValueOnce({ count: 0 } as never)

    await consumer.process(buildJob('convert-audio', jobData))

    expect(storage.deletePrefix).toHaveBeenCalledWith(
      expect.stringMatching(/^tracks\/track-1\/generations\/[a-f0-9]{16}\/$/),
    )
    expect(deadLetterQueue.add).not.toHaveBeenCalled()
    expect(recorder.supersede).toHaveBeenCalledWith(
      expect.objectContaining({ trackId: 'track-1', jobId: 'job-1', attempt: 1, step: 'PUBLISH' }),
    )
  })

  it('marks the current upload failed after all attempts are exhausted', async () => {
    const job = buildJob('convert-audio', jobData, {
      attemptsMade: 5,
      opts: { attempts: 5 },
      finishedOn: Date.now(),
    })
    recorder.finalize.mockResolvedValueOnce('CMAF_ENCODE' as never)

    await consumer.onFailed(job as never, new Error('permanent failure'))

    expect(prisma.track.updateMany).toHaveBeenCalledWith({
      where: { id: 'track-1', audioUrl: 'track.mp3' },
      data: expect.objectContaining({
        processingStatus: 'FAILED',
        processingError: 'permanent failure',
      }),
    })
    expect(deadLetterQueue.add).toHaveBeenCalledWith(
      'convert-audio-failed',
      jobData,
      expect.objectContaining({ jobId: 'failed-job-1-5' }),
    )
    expect(storage.deletePrefix).toHaveBeenCalledWith(
      expect.stringMatching(/^tracks\/track-1\/generations\/[a-f0-9]{16}\/$/),
    )
    expect(recorder.finalize).toHaveBeenCalledWith(
      expect.objectContaining({
        trackId: 'track-1',
        jobId: 'job-1',
        attempt: 5,
        deadLetterJobId: 'failed-job-1-5',
      }),
    )
    expect(Sentry.captureException).toHaveBeenCalledTimes(1)
    expect(Sentry.captureException).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({
        fingerprint: ['audio-processing', 'UNKNOWN', 'CMAF_ENCODE'],
      }),
    )
  })

  it('marks the track failed when BullMQ fails the job for good before attempts run out', async () => {
    // Exceeding maxStalledCount fails the job as unrecoverable after a single counted
    // attempt: no retry follows, so this is final even though attemptsMade < attempts.
    const job = buildJob('convert-audio', jobData, {
      attemptsMade: 1,
      opts: { attempts: 5 },
      finishedOn: Date.now(),
    })
    const error = new Error('job stalled more than allowable limit')
    error.name = 'UnrecoverableError'

    await consumer.onFailed(job as never, error)

    expect(prisma.track.updateMany).toHaveBeenCalledWith({
      where: { id: 'track-1', audioUrl: 'track.mp3' },
      data: expect.objectContaining({ processingStatus: 'FAILED' }),
    })
    expect(deadLetterQueue.add).toHaveBeenCalledWith(
      'convert-audio-failed',
      jobData,
      expect.objectContaining({ jobId: 'failed-job-1-1' }),
    )
    expect(recorder.finalize).toHaveBeenCalledWith(
      expect.objectContaining({ trackId: 'track-1', attempt: 1 }),
    )
  })

  it('leaves the track processing while BullMQ will retry the job', async () => {
    const job = buildJob('convert-audio', jobData, {
      attemptsMade: 2,
      opts: { attempts: 5 },
    })

    await consumer.onFailed(job as never, new Error('transient failure'))

    expect(prisma.track.updateMany).not.toHaveBeenCalled()
    expect(deadLetterQueue.add).not.toHaveBeenCalled()
  })

  it('logs instead of rejecting when settling a failed job throws', async () => {
    prisma.track.updateMany.mockRejectedValue(new Error('database unavailable') as never)
    const job = buildJob('convert-audio', jobData, {
      attemptsMade: 5,
      opts: { attempts: 5 },
      finishedOn: Date.now(),
    })

    await expect(consumer.onFailed(job as never, new Error('permanent failure'))).resolves.toBe(
      undefined,
    )
    expect(Sentry.captureException).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'database unavailable' }),
      expect.anything(),
    )
  })

  it('does not mark a newer upload failed when an old job exhausts retries', async () => {
    prisma.track.updateMany.mockResolvedValue({ count: 0 } as never)
    const job = buildJob('convert-audio', jobData, {
      attemptsMade: 5,
      opts: { attempts: 5 },
      finishedOn: Date.now(),
    })

    await consumer.onFailed(job as never, new Error('old upload failed'))

    expect(deadLetterQueue.add).not.toHaveBeenCalled()
    expect(storage.deletePrefix).not.toHaveBeenCalled()
    expect(recorder.finalize).not.toHaveBeenCalled()
    expect(Sentry.captureException).not.toHaveBeenCalled()
  })

  it('downloads the master by key into a per-job scratch directory and encodes that copy', async () => {
    await consumer.process(buildJob('convert-audio', jobData))

    const [, key, localPath] = downloadMock.mock.calls[0] as [unknown, string, string]
    expect(key).toBe('masters/track.mp3')
    expect(localPath).toContain('track-1-job-1-1')
    expect(convertAudioToCmafMock).toHaveBeenCalledWith(
      expect.objectContaining({ input: localPath }),
    )
  })

  it('cleans the scratch directory when the master cannot be downloaded', async () => {
    downloadMock.mockRejectedValueOnce(new Error('NoSuchKey') as never)

    await expect(consumer.process(buildJob('convert-audio', jobData))).rejects.toThrow('NoSuchKey')

    expect(convertAudioToCmafMock).not.toHaveBeenCalled()
    expect(rmMock).toHaveBeenLastCalledWith(expect.stringContaining('track-1-job-1-1'), {
      recursive: true,
      force: true,
    })
    expect(recorder.fail).toHaveBeenCalledWith(expect.objectContaining({ step: 'PREPARE_TEMP' }))
  })

  it('sends an unrecognised payload to the dead-letter queue with a reason, without throwing', async () => {
    const legacy = {
      trackId: 'track-1',
      sourceFileName: 'track.mp3',
      inputPath: '/storage/track.mp3',
      outputDir: '/storage',
      format: 'opus',
      bitrates: ['128k'],
    }

    await expect(consumer.process(buildJob('convert-audio', legacy))).resolves.toBeUndefined()

    expect(deadLetterQueue.add).toHaveBeenCalledWith(
      'convert-audio-unrecognised',
      expect.objectContaining({ reason: expect.stringContaining('masterKey'), payload: legacy }),
      expect.objectContaining({ jobId: 'unrecognised-job-1' }),
    )
    expect(prisma.track.updateMany).not.toHaveBeenCalled()
    expect(convertAudioToCmafMock).not.toHaveBeenCalled()
  })

  it('removes stale scratch directories at start-up when the worker autoruns', async () => {
    await consumer.onModuleInit()

    expect(removeStaleMock).toHaveBeenCalledWith(expect.stringContaining('bitrate-audio-jobs'))
  })

  it('marks every RUNNING row for a stalled job STALLED', async () => {
    await consumer.onStalled('job-9')

    expect(recorder.markStalledByJob).toHaveBeenCalledWith('job-9')
  })

  describe('keep-published re-encryption (#744)', () => {
    const SALT = 'a1b2c3d4e5f60718'
    const reencryptJob = { ...jobData, trigger: 'REPROCESS', keepPublished: true, generation: SALT }
    const OLD_ROOT = 'tracks/track-1/generations/0123456789abcdef'

    beforeEach(() => {
      prisma.trackFile.findMany.mockResolvedValue([
        { url: `${OLD_ROOT}/cmaf/128.m4a` },
        { url: `${OLD_ROOT}/cmaf/192.m4a` },
      ] as never)
      prisma.releaseTrack.findFirst.mockResolvedValue({ releaseId: 'release-1' } as never)
    })

    const statusWrites = () =>
      prisma.track.updateMany.mock.calls
        .map(([call]) => (call as { data: { processingStatus?: string } }).data.processingStatus)
        .filter((status) => status !== undefined)

    it('claims only a READY track and never takes it off the catalogue', async () => {
      await consumer.process(buildJob('convert-audio', reencryptJob))

      const [claim] = prisma.track.updateMany.mock.calls[0] ?? []
      expect(claim).toMatchObject({
        where: { id: 'track-1', audioUrl: 'track.mp3', processingStatus: 'READY', deletedAt: null },
      })
      expect((claim as { data: object }).data).not.toHaveProperty('processingStatus')
      expect(statusWrites().every((status) => status === 'READY')).toBe(true)
    })

    it('writes the new generation beside the served one and removes the old one afterwards', async () => {
      await consumer.process(buildJob('convert-audio', reencryptJob))

      const uploaded = storage.upload.mock.calls.map(([key]) => String(key))
      expect(uploaded.every((key) => key.includes(`-${SALT}/cmaf/`))).toBe(true)
      expect(storage.deletePrefix).toHaveBeenCalledWith(`${OLD_ROOT}/`)
      expect(storage.deletePrefix).not.toHaveBeenCalledWith(expect.stringContaining(SALT))
    })

    it('does not report the release again nor notify followers', async () => {
      await consumer.process(buildJob('convert-audio', reencryptJob))

      expect(releasePublishing.add).not.toHaveBeenCalled()
      expect(notifications.trackPublished).not.toHaveBeenCalled()
    })

    it('skips a track that is not READY any more', async () => {
      prisma.track.updateMany.mockResolvedValueOnce({ count: 0 } as never)

      await consumer.process(buildJob('convert-audio', reencryptJob))

      expect(convertAudioToCmafMock).not.toHaveBeenCalled()
    })

    it('leaves a permanently failed track READY with its old files and no error text', async () => {
      const job = buildJob('convert-audio', reencryptJob, {
        attemptsMade: 5,
        opts: { attempts: 5 },
        finishedOn: Date.now(),
      })

      await consumer.onFailed(job as never, new Error('permanent failure'))

      expect(prisma.track.updateMany).not.toHaveBeenCalled()
      expect(storage.deletePrefix).toHaveBeenCalledWith(
        expect.stringMatching(new RegExp(`-${SALT}/$`)),
      )
      expect(storage.deletePrefix).not.toHaveBeenCalledWith(`${OLD_ROOT}/`)
      expect(deadLetterQueue.add).toHaveBeenCalled()
      expect(releasePublishing.add).not.toHaveBeenCalled()
    })
  })

  describe('content encryption (ADR-0077)', () => {
    const encrypting = () =>
      new AudioProcessingConsumer(
        prisma,
        storage as never,
        deadLetterQueue as never,
        recorder,
        notifications as never,
        releasePublishing as never,
        configWith(KEK) as never,
      )

    beforeEach(() => {
      encryptMock.mockImplementation(async ({ keyId }) => encryptedCmafResult(keyId) as never)
      prisma.trackContentKey.upsert.mockResolvedValue({} as never)
      prisma.trackContentKey.deleteMany.mockResolvedValue({ count: 0 } as never)
    })

    it('encrypts every rendition under a fresh key and keeps a clear copy of the lowest', async () => {
      await encrypting().process(buildJob('convert-audio', jobData))

      expect(encryptMock).toHaveBeenCalledTimes(1)
      const [options] = encryptMock.mock.calls[0] ?? []
      expect(options).toMatchObject({
        renditions: cmafResult.renditions,
        clearBitrates: [128],
        keyId: expect.stringMatching(/^[0-9a-f]{32}$/),
        key: expect.stringMatching(/^[0-9a-f]{32}$/),
      })
      const uploadedKeys = storage.upload.mock.calls.map(([key]) =>
        String(key).replace(/^.*\/cmaf\//, ''),
      )
      expect(uploadedKeys.sort()).toEqual(['128-clear.m4a', '128.m4a', '192.m4a'])
    })

    it('publishes encrypted and clear rows with the packaged index, and the wrapped key', async () => {
      await encrypting().process(buildJob('convert-audio', jobData))
      const [options] = encryptMock.mock.calls[0] ?? []

      const rows = prisma.trackFile.upsert.mock.calls.map(
        ([call]) =>
          (call as { create: { bitrate: number; encrypted: boolean; size: number } }).create,
      )
      expect(rows.map(({ bitrate, encrypted }) => `${bitrate}:${encrypted}`).sort()).toEqual([
        '128:false',
        '128:true',
        '192:true',
      ])
      expect(rows.every(({ size }) => size % 7_100 === 0)).toBe(true)
      expect(prisma.track.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ durationTicks: 2_881_024 }) }),
      )

      const [keyWrite] = prisma.trackContentKey.upsert.mock.calls[0] ?? []
      const row = (
        keyWrite as {
          create: { keyId: string; wrappedKey: Uint8Array; iv: Uint8Array; authTag: Uint8Array }
        }
      ).create
      const stored = {
        keyId: row.keyId,
        wrappedKey: Buffer.from(row.wrappedKey),
        iv: Buffer.from(row.iv),
        authTag: Buffer.from(row.authTag),
      }
      expect(stored.keyId).toBe(options?.keyId)
      expect(stored.wrappedKey.includes(Buffer.from(String(options?.key), 'hex'))).toBe(false)
      expect(unwrapContentKey(stored, KEK)).toBe(options?.key)
    })

    it('publishes clear renditions and drops any old key when no key-encryption key is set', async () => {
      await consumer.process(buildJob('convert-audio', jobData))

      expect(encryptMock).not.toHaveBeenCalled()
      const rows = prisma.trackFile.upsert.mock.calls.map(
        ([call]) => (call as { create: { encrypted: boolean } }).create,
      )
      expect(rows.every(({ encrypted }) => encrypted === false)).toBe(true)
      expect(prisma.trackContentKey.upsert).not.toHaveBeenCalled()
      expect(prisma.trackContentKey.deleteMany).toHaveBeenCalledWith({
        where: { trackId: 'track-1' },
      })
    })
  })
})
