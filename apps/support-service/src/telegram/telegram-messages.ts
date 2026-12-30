import { z } from 'zod'

/** Names of the messages the service sends to itself; also their routing keys. */
export const TELEGRAM_MESSAGES = {
  /** One incoming message: runs the turn. */
  UPDATE: 'telegram.update',
  /** One outgoing message, rendered for Telegram on send. */
  SEND: 'telegram.send',
} as const

export const telegramUpdateSchema = z.object({
  updateId: z.number().int(),
  chatId: z.string(),
  text: z.string(),
  languageCode: z.string().optional(),
})

export const telegramSendSchema = z.object({
  chatId: z.string(),
  /** Markdown, as the assistant or the operator wrote it. */
  text: z.string(),
  citations: z.array(
    z.object({ chunkId: z.string(), title: z.string(), url: z.string().optional() }),
  ),
  locale: z.enum(['en', 'uk', 'pl']),
})

export type TelegramUpdate = z.infer<typeof telegramUpdateSchema>
export type TelegramSend = z.infer<typeof telegramSendSchema>
