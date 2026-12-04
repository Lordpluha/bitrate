import { type TakeDownActor, writeTakeDownAudit } from '@modules/admin/shared'
import { AccountPurgeService } from '@modules/users/account-purge/account-purge.service'
import { Injectable } from '@nestjs/common'
import { UserNotFoundException } from './errors'

/** An operator deleting a listener for good, without waiting for the scheduled purge. */
@Injectable()
export class AdminUserPurgeService {
  constructor(private readonly accounts: AccountPurgeService) {}

  async purge(id: string, actor: TakeDownActor): Promise<void> {
    const purged = await this.accounts.purge({
      userId: id,
      within: (tx) =>
        writeTakeDownAudit({
          tx,
          entityType: 'admin-users',
          entityId: id,
          action: 'admin-users.purge',
          before: {},
          after: { purged: true },
          ...actor,
        }),
    })
    if (!purged) throw new UserNotFoundException(id)
  }
}
