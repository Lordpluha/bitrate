import { SUPPORTED_LOCALES } from '@bitrate/support-core'
import { paginationQuerySchema } from '@common/pagination'
import { SUPPORT_AUDIENCES, SUPPORT_CHANNELS } from '@modules/support'
import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'

/** Always newest first: the list shows what users are asking now. */
export const ListSupportKnowledgeGapsQuerySchema = paginationQuerySchema.extend({
  channel: z.enum(SUPPORT_CHANNELS).optional(),
  audience: z.enum(SUPPORT_AUDIENCES).optional(),
  locale: z.enum(SUPPORTED_LOCALES).optional(),
})

export class ListSupportKnowledgeGapsQueryDto extends createZodDto(
  ListSupportKnowledgeGapsQuerySchema,
) {}
