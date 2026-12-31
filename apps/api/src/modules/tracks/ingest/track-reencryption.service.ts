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
import { AudioConversionProducer } from '../processing/audio-conversion.producer'
import { getMasterKey } from '../shared/audio-storage-keys'
import { invalidateTrackCaches } from './track-caches'

/** Published tracks whose renditions predate encryption (ADR-0077): ready, live, without a key. */
const UNENCRYPTED_PUBLISHED = {
  processingStatus: 'READY',
  deletedAt: null,
  contentKey: null,
  audioFiles: { some: { format: CMAF_FORMAT } },
} as const

/** Candidates read per database round trip, and checked against the queue and storage at once. */
const CANDIDATE_PAGE = 25

const CANDIDATE_SELECT = {
  id: true,
  artistId: true,
  audioUrl: true,
  audioFiles: { where: { format: CMAF_FORMAT }, select: { bitrate: true } },
} as const

type Candidate = {
  id: string
  artistId: string
  audioUrl: string
  audioFiles: { bitrate: number }[]
}

/** `retry`: its last conversion failed, so it only gets a place nobody else needs. */
type Readiness = 'ready' | 'retry' | 'skip'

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
   *
   * Runs inside a request, so it never downloads a master: 25 of them outlast the proxy's timeout.
   * A master that turns out to be unreadable fails its job instead, and from then on goes last.
   * Neither such tracks nor skipped ones can hold back the ones behind them.
   * @throws ConflictException when no key-encryption key is set: the job would publish clear files.
   */
  async queueBatch({ limit }: QueueReencryptionInput): Promise<ReencryptionBatch> {
    if (!this.config.get('PLAYBACK_KEY_ENCRYPTION_KEY')) {
      throw new ConflictException(TRACK_ERRORS.ENCRYPTION_KEY_MISSING)
    }

    const { chosen, skipped } = await this.chooseTracks(limit)
    for (const track of chosen) await this.queueOne(track)
    if (chosen.length > 0) await invalidateTrackCaches(this.cache)

    const queued = chosen.length
    const remaining = await this.countRemaining()
    this.logger.log(`Queued ${queued} re-encryption(s); ${remaining} unencrypted track(s) left`)
    return { queued, skipped, remaining }
  }

  /** Published tracks still without encryption, those already queued included. */
  countRemaining(): Promise<number> {
    return this.prisma.track.count({ where: UNENCRYPTED_PUBLISHED })
  }

  /** Up to `limit` tracks to queue: the ones never failed first, then earlier failures. */
  private async chooseTracks(limit: number) {
    const ready: Candidate[] = []
    const retry: Candidate[] = []
    let skipped = 0

    for await (const page of this.candidatePages()) {
      const readiness = await Promise.all(page.map((track) => this.readinessOf(track)))
      for (const [index, track] of page.entries()) {
        if (ready.length === limit) break
        if (readiness[index] === 'ready') ready.push(track)
        else if (readiness[index] === 'retry') retry.push(track)
        else skipped += 1
      }
      if (ready.length === limit) break
    }

    return { chosen: [...ready, ...retry].slice(0, limit), skipped }
  }

  /**
   * Every unencrypted published track, oldest first (ids are UUID v7). Pages continue after the
   * last id rather than by offset, because finished jobs drop out of the set in the meantime.
   */
  private async *candidatePages(): AsyncGenerator<Candidate[]> {
    let after: string | undefined
    while (true) {
      const page: Candidate[] = await this.prisma.track.findMany({
        where: { ...UNENCRYPTED_PUBLISHED, ...(after ? { id: { gt: after } } : {}) },
        select: CANDIDATE_SELECT,
        orderBy: { id: 'asc' },
        take: CANDIDATE_PAGE,
      })
      yield page
      if (page.length < CANDIDATE_PAGE) return
      after = page.at(-1)?.id
    }
  }

  private async readinessOf({ id, audioUrl }: Candidate): Promise<Readiness> {
    const last = await this.conversions.lastJobStatus(id, audioUrl)
    if (last === 'live') return 'skip'
    if (!(await this.storage.exists(getMasterKey(audioUrl)))) {
      this.logger.warn(`Track ${id} cannot be re-encrypted: its master is missing`)
      return 'skip'
    }
    return last === 'failed' ? 'retry' : 'ready'
  }

  /** Queues one track at the bitrates it is already served in. */
  private async queueOne({ id, artistId, audioUrl, audioFiles }: Candidate) {
    const bitrates = [...new Set(audioFiles.map((file) => file.bitrate))].sort((a, b) => a - b)
    await this.conversions.enqueue({
      trackId: id,
      artistId,
      sourceFileName: audioUrl,
      bitrates: bitrates.map((bitrate) => `${bitrate}k`),
      trigger: 'REPROCESS',
      reencrypt: { generation: randomBytes(8).toString('hex') },
    })
  }
}
