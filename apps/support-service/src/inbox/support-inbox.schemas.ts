import { SUPPORTED_LOCALES } from '@bitrate/support-core'
import { z } from 'zod'
import { MAX_SUPPORT_MESSAGE_CHARS } from '../chat/support-limits.js'
import { paginationQuerySchema } from '../pagination.js'
import { KNOWLEDGE_GAP_OUTCOMES } from './entities/index.js'
import {
  SUPPORT_AUDIENCES,
  SUPPORT_CHANNELS,
  SUPPORT_TICKET_STATUSES,
} from './support-inbox-filter.js'

/** Always newest activity first, so there is no `sort`: the inbox is a work queue. */
export const listConversationsSchema = paginationQuerySchema.extend({
  status: z.enum(SUPPORT_TICKET_STATUSES).optional(),
  channel: z.enum(SUPPORT_CHANNELS).optional(),
  audience: z.enum(SUPPORT_AUDIENCES).optional(),
})

/** Always newest first: the list shows what users are asking now. */
export const listKnowledgeGapsSchema = paginationQuerySchema.extend({
  channel: z.enum(SUPPORT_CHANNELS).optional(),
  audience: z.enum(SUPPORT_AUDIENCES).optional(),
  locale: z.enum(SUPPORTED_LOCALES).optional(),
  outcome: z.enum(KNOWLEDGE_GAP_OUTCOMES).optional(),
})

export const replySchema = z.object({
  text: z.string().trim().min(1).max(MAX_SUPPORT_MESSAGE_CHARS),
})

/** Id of the operator the operator API authenticated, for the log. */
export const operatorIdSchema = z.uuid()
