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
   * still live, or whose master is missing, is skipped and stays in `remaining`.
   * @throws ConflictException when no key-encryption key is set: the job would publish clear files.
   */
  async queueBatch({ limit }: QueueReencryptionInput): Promise<ReencryptionBatch> {
    if (!this.config.get('PLAYBACK_KEY_ENCRYPTION_KEY')) {
      throw new ConflictException(TRACK_ERRORS.ENCRYPTION_KEY_MISSING)
    }

    const candidates = await this.prisma.track.findMany({
      where: UNENCRYPTED_PUBLISHED,
      select: { id: true, artistId: true, audioUrl: true },
      orderBy: { createdAt: 'asc' },
      take: limit,
    })

    let queued = 0
    for (const track of candidates) {
      if (await this.queueOne(track)) queued += 1
    }
    if (queued > 0) await invalidateTrackCaches(this.cache)

    const remaining = await this.prisma.track.count({ where: UNENCRYPTED_PUBLISHED })
    this.logger.log(`Queued ${queued} re-encryption(s); ${remaining} unencrypted track(s) left`)
    return { queued, skipped: candidates.length - queued, remaining }
  }

  /** Queues one track; false when it is already converting or its master is gone. */
  private async queueOne(track: { id: string; artistId: string; audioUrl: string }) {
    if (await this.conversions.hasLiveJob(track.id, track.audioUrl)) return false

    const masterKey = getMasterKey(track.audioUrl)
    if (!(await this.storage.exists(masterKey))) {
      this.logger.warn(`Track ${track.id} cannot be re-encrypted: its master is missing`)
      return false
    }

    const { metadata, bytes } = await probeStoredMaster(this.storage, masterKey, track.audioUrl)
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
}
