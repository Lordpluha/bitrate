import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core'
import { ToggleArtistPromotionUseCase } from '@application/artists'
import { SessionStore } from '@application/session'
import { type ArtistDetail, canChangePromotion } from '@domain/artist'
import { TranslocoPipe } from '@jsverse/transloco'
import { NgIcon, provideIcons } from '@ng-icons/core'
import { lucideCheck, lucideX } from '@ng-icons/lucide'
import { HlmButtonImports } from '@spartan-ng/helm/button'

/**
 * The header button that turns AI promotion on or off. Shown only to operators with
 * `artists:promotion`, and only on a live account. The page owns the record and the error
 * banner, so this reports back through `changed` and `failed`.
 */
@Component({
  selector: 'app-artist-promotion-action',
  imports: [HlmButtonImports, NgIcon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideIcons({ lucideCheck, lucideX })],
  template: `
    @let a = artist();
    @if (canSwitch() && switchable(a)) {
      <button hlmBtn variant="secondary" type="button" [disabled]="switching()" (click)="switch()">
        <ng-icon [name]="a.promotionEnabled ? 'lucideX' : 'lucideCheck'" aria-hidden="true" />
        {{
          (a.promotionEnabled ? 'artist.promotion.turnOff' : 'artist.promotion.turnOn') | transloco
        }}
      </button>
    }
  `,
})
export class ArtistPromotionAction {
  private readonly toggle = inject(ToggleArtistPromotionUseCase)

  readonly artist = input.required<ArtistDetail>()
  readonly changed = output<void>()
  readonly failed = output<void>()

  protected readonly canSwitch = inject(SessionStore).can('artists:promotion')
  protected readonly switching = signal(false)

  protected switchable(artist: ArtistDetail): boolean {
    return canChangePromotion(artist).allowed
  }

  protected async switch(): Promise<void> {
    this.switching.set(true)
    try {
      await this.toggle.execute(this.artist())
      this.changed.emit()
    } catch {
      this.failed.emit()
    } finally {
      this.switching.set(false)
    }
  }
}
