import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import type { AppConfig } from '@common/config'
import { PrismaService } from '@infra/prisma/prisma.service'
import { STORAGE_SERVICE } from '@infra/storage/storage.constants'
import type { StorageService } from '@infra/storage/storage.types'
import {
  createJobScratchDir,
  downloadObjectToFile,
  getJobScratchBase,
} from '@modules/tracks/shared'
import { Inject, Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { classifyGenres } from './classify-genres'

/** A live recording whose master nobody has listened to yet. */
type PendingRecording = { id: string; audioKey: string; duration: number | null }

/**
 * Listens to the masters of draft releases and stores the genres it heard as suggestion
 * evidence. The rows are the work list: `genresDetectedAt` is empty until a master was claimed,
 * and attaching another master empties it again.
 */
@Injectable()
export class GenreDetectionService {
  private readonly logger = new Logger(GenreDetectionService.name)

  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  /** Handles one waiting recording; false when none is waiting. */
  async detectNext(): Promise<boolean> {
    const recording = await this.nextPending()
    if (!recording) return false
    if (!(await this.claim(recording))) return true
    const started = Date.now()
    try {
      const genres = await this.listen(recording)
      // The key keeps a result for a master replaced meanwhile off the new one.
      await this.prisma.artistTrackDraft.updateMany({
        where: { id: recording.id, audioKey: recording.audioKey, deletedAt: null },
        data: { detectedGenres: genres },
      })
      this.logger.log(
        `Heard ${genres.join(', ') || 'no genre'} in recording ${recording.id} (${Date.now() - started} ms)`,
      )
    } catch (error) {
      // The claim stands, so an unreadable master is not tried forever: it costs a suggestion.
      this.logger.warn(`Genre detection of recording ${recording.id} failed: ${error}`)
    }
    return true
  }

  private async nextPending(): Promise<PendingRecording | null> {
    const row = await this.prisma.artistTrackDraft.findFirst({
      where: {
        genresDetectedAt: null,
        audioKey: { not: null },
        deletedAt: null,
        release: { status: 'DRAFT', deletedAt: null },
      },
      // The newest first: its artist is most likely still in the workspace.
      orderBy: { updatedAt: 'desc' },
      select: { id: true, audioKey: true, duration: true },
    })
    return row?.audioKey ? { ...row, audioKey: row.audioKey } : null
  }

  /** Marks the master as listened to before the work starts, so no other worker takes it. */
  private async claim({ id, audioKey }: PendingRecording): Promise<boolean> {
    const { count } = await this.prisma.artistTrackDraft.updateMany({
      where: { id, audioKey, genresDetectedAt: null, deletedAt: null },
      data: { genresDetectedAt: new Date() },
    })
    return count === 1
  }

  private async listen({ audioKey, duration }: PendingRecording): Promise<string[]> {
    const scratch = await createJobScratchDir(getJobScratchBase(), 'genres-')
    try {
      const path = join(scratch, 'master')
      await downloadObjectToFile(this.storage, audioKey, path)
      const model = this.config.get('GENRE_DETECTION_MODEL_PATH', { infer: true })
      return await classifyGenres(model, path, duration)
    } finally {
      await rm(scratch, { recursive: true, force: true })
    }
  }
}
