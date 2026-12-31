import { inject, Injectable } from '@angular/core'
import { TrackReencryptionRepository } from '@domain/track'

/** How many published tracks were uploaded before encryption and still have none. */
@Injectable({ providedIn: 'root' })
export class CountUnencryptedTracksUseCase {
  private readonly reencryption = inject(TrackReencryptionRepository)

  execute(): Promise<number> {
    return this.reencryption.countRemaining()
  }
}
