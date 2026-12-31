import { randomBytes } from 'node:crypto'
import type { AppConfig } from '@common/config'
import { CacheService } from '@infra/cache/cache.service'
import { PrismaService } from '@infra/prisma/prisma.service'
import { STORAGE_SERVICE } from '@infra/storage/storage.constants'
import type { StorageService } from '@infra/storage/storage.types'
import { ConflictException, Inject, Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { TRACK_ERRORS } from '../errors'
import { CMAF_FORMAT } from '../processing/audio-artifact.types'
import { AudioConversionProducer, toInputProbe } from '../processing/audio-conversion.producer'
import { getMasterKey } from '../shared/audio-storage-keys'
import { probeStoredMaster } from '../shared/stored-master-probe'
import { getTargetBitrates } from '../shared/track-audio.helpers'
import { invalidateTrackCaches } from './track-caches'

/** Published tracks whose renditions predate encryption (ADR-0077): ready, live, without a key. */
const UNENCRYPTED_PUBLISHED = {
  processingStatus: 'READY',
  deletedAt: null,
  contentKey: null,
  audioFiles: { some: { format: CMAF_FORMAT } },
} as const

/** Candidates read per database round trip while a batch looks for tracks it can queue. */
const CANDIDATE_PAGE = 100

const CANDIDATE_SELECT = { id: true, artistId: true, audioUrl: true } as const

type Candidate = { id: string; artistId: string; audioUrl: string }

/** Input for {@link TrackReencryptionService.queueBatch}. */
export type QueueReencryptionInput = { limit: number }

/** What one batch did: jobs queued, tracks skipped, and unencrypted tracks still left. */
export type ReencryptionBatch = { queued: number; skipped: number; remaining: number }

/**
 * Re-encrypts tracks published before encryption without taking them off the catalogue (#744):
 * each job keeps the track READY, writes a generation folder of its own and swaps it in through
 * the usual publish transaction. The worker's concurrency paces the queue.
 */
@Injectable()
export class TrackReencryptionService {
  private readonly logger = new Logger(TrackReencryptionService.name, { timestamp: true })

  constructor(
    private readonly prisma: PrismaService,
    private readonly conversions: AudioConversionProducer,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
    private readonly cache: CacheService,
    private readonly config: ConfigService<AppConfig>,
  ) {}

  /**
   * Queues up to `limit` unencrypted published tracks, oldest first. A track whose conversion is
   * still live, or whose master is missing or unreadable, is skipped and stays in `remaining`.
   * Skipped tracks do not use up the limit: the batch reads on past them, so tracks that can
   * never be re-encrypted cannot hold back the ones behind them.
   * @throws ConflictException when no key-encryption key is set: the job would publish clear files.
   */
  async queueBatch({ limit }: QueueReencryptionInput): Promise<ReencryptionBatch> {
    if (!this.config.get('PLAYBACK_KEY_ENCRYPTION_KEY')) {
      throw new ConflictException(TRACK_ERRORS.ENCRYPTION_KEY_MISSING)
    }

    let queued = 0
    let skipped = 0
    for await (const track of this.candidates()) {
      if (await this.queueOne(track)) queued += 1
      else skipped += 1
      if (queued === limit) break
    }
    if (queued > 0) await invalidateTrackCaches(this.cache)

    const remaining = await this.countRemaining()
    this.logger.log(`Queued ${queued} re-encryption(s); ${remaining} unencrypted track(s) left`)
    return { queued, skipped, remaining }
  }

  /** Published tracks still without encryption, those already queued included. */
  countRemaining(): Promise<number> {
    return this.prisma.track.count({ where: UNENCRYPTED_PUBLISHED })
  }

  /**
   * Every unencrypted published track, oldest first, read page by page. Pages continue after the
   * last id rather than by offset, because finished jobs drop out of the set in the meantime.
   */
  private async *candidates(): AsyncGenerator<Candidate> {
    let after: string | undefined
    while (true) {
      const page: Candidate[] = await this.prisma.track.findMany({
        where: { ...UNENCRYPTED_PUBLISHED, ...(after ? { id: { gt: after } } : {}) },
        select: CANDIDATE_SELECT,
        orderBy: { id: 'asc' },
        take: CANDIDATE_PAGE,
      })
      yield* page
      if (page.length < CANDIDATE_PAGE) return
      after = page.at(-1)?.id
    }
  }

  /** Queues one track; false when it is already converting or its master cannot be read. */
  private async queueOne(track: Candidate) {
    if (await this.conversions.hasLiveJob(track.id, track.audioUrl)) return false

    const masterKey = getMasterKey(track.audioUrl)
    if (!(await this.storage.exists(masterKey))) {
      this.logger.warn(`Track ${track.id} cannot be re-encrypted: its master is missing`)
      return false
    }

    const probe = await this.probeMaster(track.id, masterKey, track.audioUrl)
    if (!probe) return false

    const { metadata, bytes } = probe
    await this.conversions.enqueue({
      trackId: track.id,
      artistId: track.artistId,
      sourceFileName: track.audioUrl,
      bitrates: getTargetBitrates(metadata.bitrate),
      trigger: 'REPROCESS',
      input: toInputProbe(metadata, bytes),
      reencrypt: { generation: randomBytes(8).toString('hex') },
    })
    return true
  }

  /** The master's metadata, or null when the file cannot be read as audio. */
  private async probeMaster(trackId: string, masterKey: string, audioUrl: string) {
    try {
      return await probeStoredMaster(this.storage, masterKey, audioUrl)
    } catch (error) {
      this.logger.warn(`Track ${trackId} cannot be re-encrypted: its master is unreadable`, error)
      return null
    }
  }
}
