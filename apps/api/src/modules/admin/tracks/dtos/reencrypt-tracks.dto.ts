import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'

/** Tracks one re-encryption batch queues by default; the worker paces them two at a time. */
const DEFAULT_REENCRYPT_BATCH = 25

/** Body of `POST /admin/tracks/reencrypt` (#744). */
export const ReencryptTracksSchema = z.object({
  limit: z.number().int().min(1).max(100).default(DEFAULT_REENCRYPT_BATCH),
})

export class ReencryptTracksDto extends createZodDto(ReencryptTracksSchema) {}
