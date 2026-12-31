import type { ApiSchemas } from '@bitrate/contracts/admin'
import { HttpClient, HttpErrorResponse } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import {
  EncryptionKeyMissingError,
  type ReencryptionBatch,
  TrackReencryptionRepository,
} from '@domain/track'
import { firstValueFrom } from 'rxjs'
import { ADMIN_API } from '../http/api.config'
import { reencryptionBatchDto, reencryptionStatusDto } from './track-reencryption.dto'

const HTTP_CONFLICT = 409

@Injectable()
export class HttpTrackReencryptionRepository extends TrackReencryptionRepository {
  private readonly http = inject(HttpClient)
  private readonly url = `${ADMIN_API}/tracks/reencrypt`

  override async countRemaining(): Promise<number> {
    const response = await firstValueFrom(this.http.get<unknown>(this.url))

    return reencryptionStatusDto.parse(response).remaining
  }

  override async queueBatch(limit: number): Promise<ReencryptionBatch> {
    const body: ApiSchemas['ReencryptTracksDto'] = { limit }
    try {
      return reencryptionBatchDto.parse(
        await firstValueFrom(this.http.post<unknown>(this.url, body)),
      )
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === HTTP_CONFLICT) {
        throw new EncryptionKeyMissingError()
      }
      throw error
    }
  }
}
