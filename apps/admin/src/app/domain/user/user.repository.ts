import type { BatchResult, Page, PageRequest, TakeDownInput } from '../shared'
import type { ListeningHistoryEntry } from './listening-history'
import type { User, UserDetail, UserFilter } from './user'

export type ListUsersQuery = PageRequest & {
  filter: UserFilter
}

/** The port the listeners screens talk to. */
export abstract class UserRepository {
  abstract list(query: ListUsersQuery): Promise<Page<User>>
  abstract getById(id: string): Promise<UserDetail>
  /** Soft-deletes the account — the API also revokes its sessions. */
  abstract deactivate(input: TakeDownInput): Promise<void>
  /** Deactivates every id independently; a row that fails does not stop the others. */
  abstract deactivateMany(ids: readonly string[]): Promise<BatchResult>
  abstract restore(input: TakeDownInput): Promise<void>
  /** Deletes the account and its data for good. */
  abstract purge(input: TakeDownInput): Promise<void>
  /** @returns How many sessions were revoked. */
  abstract revokeSessions(input: TakeDownInput): Promise<number>
  /** Newest first. */
  abstract listListeningHistory(userId: string, page: number): Promise<Page<ListeningHistoryEntry>>
}
