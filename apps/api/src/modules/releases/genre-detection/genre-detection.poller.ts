import type { AppConfig } from '@common/config'
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import type { GenreDetectionService } from './genre-detection.service'

/** How long an idle worker waits before it looks for new masters again. */
export const GENRE_DETECTION_INTERVAL_MS = 15_000

/**
 * Drains waiting recordings one at a time while detection is switched on. It polls the database
 * instead of using a queue: BullMQ is leaving the project (ADR-0086), and a late or missed
 * suggestion is harmless.
 */
@Injectable()
export class GenreDetectionPoller implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(GenreDetectionPoller.name)
  private timer: NodeJS.Timeout | undefined
  private stopped = false

  constructor(
    private readonly detection: GenreDetectionService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  onApplicationBootstrap() {
    if (this.config.get('GENRE_DETECTION_ENABLED', { infer: true })) this.schedule(0)
  }

  onApplicationShutdown() {
    this.stopped = true
    clearTimeout(this.timer)
  }

  private schedule(delay: number) {
    if (this.stopped) return
    this.timer = setTimeout(() => void this.run(), delay)
  }

  /** One recording, then the next at once, or a pause when none waits or the database fails. */
  private async run() {
    let found = false
    try {
      found = await this.detection.detectNext()
    } catch (error) {
      this.logger.warn(`Looking for recordings to listen to failed: ${error}`)
    }
    this.schedule(found ? 0 : GENRE_DETECTION_INTERVAL_MS)
  }
}
