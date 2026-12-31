import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core'
import { CountUnencryptedTracksUseCase, ReencryptTracksUseCase } from '@application/catalog'
import {
  EncryptionKeyMissingError,
  REENCRYPTION_BATCH_SIZE,
  type ReencryptionBatch,
} from '@domain/track'
import { TranslocoPipe } from '@jsverse/transloco'
import { NgIcon, provideIcons } from '@ng-icons/core'
import { lucideLock } from '@ng-icons/lucide'
import { HlmButtonImports } from '@spartan-ng/helm/button'
import { HlmDialogImports } from '@spartan-ng/helm/dialog'

/** Failures are stored as keys and translated when shown. */
const ERROR: Record<'keyMissing' | 'queue', string> = {
  keyMissing: 'catalog.reencrypt.error.keyMissing',
  queue: 'catalog.reencrypt.error.queue',
}

/**
 * The catalog's "encrypt old tracks" action: queues the next batch of tracks published before
 * encryption, after a confirmation. Shows nothing once every published track is encrypted. The
 * page decides whether the operator may see it (`tracks:reprocess`).
 */
@Component({
  selector: 'app-reencrypt-tracks',
  imports: [HlmButtonImports, HlmDialogImports, NgIcon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideIcons({ lucideLock })],
  templateUrl: './reencrypt-tracks.html',
})
export class ReencryptTracks {
  private readonly countUnencrypted = inject(CountUnencryptedTracksUseCase)
  private readonly reencryptTracks = inject(ReencryptTracksUseCase)

  /** Unencrypted published tracks; `null` until counted. */
  protected readonly remaining = signal<number | null>(null)
  protected readonly countFailed = signal(false)
  protected readonly confirming = signal(false)
  protected readonly pending = signal(false)
  protected readonly failure = signal<string | null>(null)
  protected readonly result = signal<ReencryptionBatch | null>(null)

  protected readonly batchSize = computed(() =>
    Math.min(this.remaining() ?? 0, REENCRYPTION_BATCH_SIZE),
  )

  constructor() {
    void this.count()
  }

  protected async count(): Promise<void> {
    this.countFailed.set(false)
    try {
      this.remaining.set(await this.countUnencrypted.execute())
    } catch {
      this.countFailed.set(true)
    }
  }

  protected ask(): void {
    this.failure.set(null)
    this.result.set(null)
    this.confirming.set(true)
  }

  protected dismiss(): void {
    this.confirming.set(false)
  }

  protected async confirm(): Promise<void> {
    this.pending.set(true)
    try {
      const batch = await this.reencryptTracks.execute()
      this.result.set(batch)
      this.remaining.set(batch.remaining)
    } catch (error) {
      this.failure.set(error instanceof EncryptionKeyMissingError ? ERROR.keyMissing : ERROR.queue)
    } finally {
      this.pending.set(false)
      this.confirming.set(false)
    }
  }
}
