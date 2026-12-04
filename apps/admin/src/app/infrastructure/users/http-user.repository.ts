import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { firstValueFrom } from 'rxjs'
import type { BatchResult, Page, TakeDownInput } from '@domain/shared'
import {
  LISTENING_HISTORY_PAGE_SIZE,
  type ListUsersQuery,
  type ListeningHistoryEntry,
  type User,
  type UserDetail,
  UserRepository,
} from '@domain/user'
import { ADMIN_API } from '../http/api.config'
import { batchResultDto, buildBatchBody, toBatchResult } from '../http/batch-result.dto'
import { buildTakeDownBody, revokeSessionsResultDto } from '../http/take-down.dto'
import { toReadError } from '../http/to-read-error'
import { toResourceWriteError } from '../http/to-resource-write-error'
import { fetchPage } from '../http/wire-page'
import { listeningHistoryPageDto } from './listening-history.dto'
import { toListeningHistoryEntry } from './listening-history.mapper'
import { userDetailDto, userPageDto } from './user.dto'
import { toUser, toUserDetail, toUserListFilters } from './user.mapper'

@Injectable()
export class HttpUserRepository extends UserRepository {
  private readonly http = inject(HttpClient)
  private readonly base = `${ADMIN_API}/users`

  override list({ page, limit, filter }: ListUsersQuery): Promise<Page<User>> {
    return fetchPage({
      http: this.http,
      url: this.base,
      page,
      limit,
      filters: toUserListFilters(filter),
      schema: userPageDto,
      toDomain: toUser,
    })
  }

  override async getById(id: string): Promise<UserDetail> {
    let response: unknown
    try {
      response = await firstValueFrom(this.http.get<unknown>(`${this.base}/${id}`))
    } catch (error) {
      throw toReadError(error)
    }

    return toUserDetail(userDetailDto.parse(response))
  }

  override async deactivate({ id, reason }: TakeDownInput): Promise<void> {
    try {
      await firstValueFrom(
        this.http.delete(`${this.base}/${id}`, { body: buildTakeDownBody(reason) }),
      )
    } catch (error) {
      throw toResourceWriteError(error, 'deactivate')
    }
  }

  override async deactivateMany(ids: readonly string[]): Promise<BatchResult> {
    const response = await firstValueFrom(
      this.http.post<unknown>(`${this.base}/batch/deactivate`, buildBatchBody(ids)),
    )

    return toBatchResult(batchResultDto.parse(response))
  }

  override async restore({ id, reason }: TakeDownInput): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${this.base}/${id}/restore`, buildTakeDownBody(reason)))
    } catch (error) {
      throw toResourceWriteError(error, 'restore')
    }
  }

  override async purge({ id, reason }: TakeDownInput): Promise<void> {
    try {
      await firstValueFrom(
        this.http.delete(`${this.base}/${id}/permanent`, { body: buildTakeDownBody(reason) }),
      )
    } catch (error) {
      throw toResourceWriteError(error, 'purge')
    }
  }

  override async revokeSessions({ id, reason }: TakeDownInput): Promise<number> {
    const response = await firstValueFrom(
      this.http.post<unknown>(`${this.base}/${id}/sessions/revoke`, buildTakeDownBody(reason)),
    )

    return revokeSessionsResultDto.parse(response).revoked
  }

  override listListeningHistory(
    userId: string,
    page: number,
  ): Promise<Page<ListeningHistoryEntry>> {
    return fetchPage({
      http: this.http,
      url: `${this.base}/${userId}/listening-history`,
      page,
      limit: LISTENING_HISTORY_PAGE_SIZE,
      schema: listeningHistoryPageDto,
      toDomain: toListeningHistoryEntry,
    })
  }
}
