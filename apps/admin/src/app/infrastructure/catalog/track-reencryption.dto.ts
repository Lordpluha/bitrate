import type { ApiSchemas } from '@bitrate/contracts/admin'
import * as z from 'zod'

/** `GET /admin/tracks/reencrypt`. */
export const reencryptionStatusDto = z.object({
  remaining: z.number().int(),
}) satisfies z.ZodType<ApiSchemas['ReencryptionStatusEntity']>

/** `POST /admin/tracks/reencrypt`. */
export const reencryptionBatchDto = z.object({
  queued: z.number().int(),
  skipped: z.number().int(),
  remaining: z.number().int(),
}) satisfies z.ZodType<ApiSchemas['ReencryptionBatchEntity']>
