import { inject, Injectable } from '@angular/core'
import { type Artist, ArtistRepository, canChangePromotion, nextPromotion } from '@domain/artist'
import { ActionNotAllowedError } from '@domain/shared'

/** Turns AI promotion on or off for an artist. Which way it flips is the domain's call. */
@Injectable({ providedIn: 'root' })
export class ToggleArtistPromotionUseCase {
  private readonly artists = inject(ArtistRepository)

  /**
   * @throws {ActionNotAllowedError} When the account is deactivated — the API refuses this with
   * a 409.
   */
  execute(artist: Artist): Promise<Artist> {
    const decision = canChangePromotion(artist)
    if (!decision.allowed) {
      throw new ActionNotAllowedError(decision.reason)
    }

    return this.artists.setPromotion({ id: artist.id, enabled: nextPromotion(artist) })
  }
}
