import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import type { ArtistDetail } from '@domain/artist'
import { TranslocoPipe } from '@jsverse/transloco'
import { provideIcons } from '@ng-icons/core'
import { lucideTrendingUp } from '@ng-icons/lucide'
import { KvRow, Tile } from '@presentation/components'
import { HlmBadgeImports } from '@spartan-ng/helm/badge'

/** Whether AI promotion is on for the artist (spec ai-artist-promotion, rollout step 10). */
@Component({
  selector: 'app-artist-promotion-tile',
  imports: [HlmBadgeImports, KvRow, Tile, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideIcons({ lucideTrendingUp })],
  templateUrl: './artist-promotion-tile.html',
})
export class ArtistPromotionTile {
  readonly artist = input.required<ArtistDetail>()
}
