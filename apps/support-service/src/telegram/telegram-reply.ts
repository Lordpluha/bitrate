import { isLocale } from '@bitrate/support-core'
import type { SupportConversation } from '../generated/prisma/client.js'
import type { TelegramSend } from './telegram-messages.js'

/** An operator's reply as an outgoing message; undefined when the conversation is not in Telegram. */
export function telegramReply(
  { channel, externalId, locale }: Pick<SupportConversation, 'channel' | 'externalId' | 'locale'>,
  text: string,
): TelegramSend | undefined {
  if (channel !== 'TELEGRAM' || !externalId) return undefined
  return { chatId: externalId, text, citations: [], locale: isLocale(locale) ? locale : 'en' }
}
