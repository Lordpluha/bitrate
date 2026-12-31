import { ApiProperty } from '@nestjs/swagger'

/** What one re-encryption batch did. */
export class ReencryptionBatchEntity {
  /** Jobs queued by this call. */
  @ApiProperty({ type: 'integer' })
  queued: number

  /** Tracks passed over: already converting, or without a readable master. */
  @ApiProperty({ type: 'integer' })
  skipped: number

  /** Published tracks without encryption, those just queued included. */
  @ApiProperty({ type: 'integer' })
  remaining: number
}
