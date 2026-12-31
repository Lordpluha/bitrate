import { ApiProperty } from '@nestjs/swagger'

/** How much of the published catalogue is still unencrypted. */
export class ReencryptionStatusEntity {
  /** Published tracks without encryption, those already queued included. */
  @ApiProperty({ type: 'integer' })
  remaining: number
}
