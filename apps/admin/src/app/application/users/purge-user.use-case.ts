import { inject, Injectable } from '@angular/core'
import type { TakeDownInput } from '@domain/shared'
import { UserRepository } from '@domain/user'

/** Deletes a listener and their data for good; works on active and deactivated accounts. */
@Injectable({ providedIn: 'root' })
export class PurgeUserUseCase {
  private readonly users = inject(UserRepository)

  execute(input: TakeDownInput): Promise<void> {
    return this.users.purge(input)
  }
}
