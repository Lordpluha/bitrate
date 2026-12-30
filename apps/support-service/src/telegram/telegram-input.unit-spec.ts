import { describe, expect, it, vi } from 'vitest'
import type { PrismaService } from '../prisma/prisma.service.js'
import { checkContactRate } from './check-contact-rate.js'
import { parseTelegramUpdate } from './parse-telegram-update.js'
import { telegramLocale } from './telegram-locale.js'
import { isTelegramSecret } from './telegram-secret.js'

const privateText = (text: string, extra: Record<string, unknown> = {}) => ({
  update_id: 7,
  message: {
    message_id: 1,
    date: 1,
    chat: { id: 42, type: 'private' },
    from: { id: 42, is_bot: false, first_name: 'A', language_code: 'uk' },
    text,
    ...extra,
  },
})

describe('parseTelegramUpdate', () => {
  it('takes the text, chat and language of a private message', () => {
    expect(parseTelegramUpdate(privateText('Привіт'))).toEqual({
      updateId: 7,
      chatId: '42',
      text: 'Привіт',
      languageCode: 'uk',
    })
  })

  it.each([
    [
      'a group message',
      {
        ...privateText('hi'),
        message: { ...privateText('hi').message, chat: { id: -5, type: 'group' } },
      },
    ],
    [
      'a photo without text',
      { update_id: 8, message: { chat: { id: 42, type: 'private' }, photo: [] } },
    ],
    ['a blank message', privateText('   ')],
    ['an edited message', { update_id: 9, edited_message: privateText('x').message }],
    ['something that is not an update', { hello: 'world' }],
  ])('ignores %s', (_label, body) => {
    expect(parseTelegramUpdate(body)).toBeNull()
  })
})

describe('isTelegramSecret', () => {
  it('accepts only the exact secret', () => {
    expect(isTelegramSecret('s3cret-value-1234', 's3cret-value-1234')).toBe(true)
    expect(isTelegramSecret('s3cret-value-1234', 's3cret-value-1235')).toBe(false)
    expect(isTelegramSecret('s3cret-value-1234', 'short')).toBe(false)
    expect(isTelegramSecret('s3cret-value-1234', undefined)).toBe(false)
  })
})

describe('telegramLocale', () => {
  it.each([
    ['uk', 'uk'],
    ['pl', 'pl'],
    ['en-GB', 'en'],
    ['de', 'en'],
    [undefined, 'en'],
  ])('maps %s to %s', (code, locale) => {
    expect(telegramLocale(code)).toBe(locale)
  })
})

describe('checkContactRate', () => {
  const NOW = Date.UTC(2026, 11, 30, 10, 0, 30)
  const at = (count: number) => {
    const upsert = vi.fn(async (_args: unknown) => ({ count }))
    const prisma = { contactRate: { upsert } } as unknown as PrismaService
    return { upsert, rate: checkContactRate(prisma, 'telegram', '42', NOW) }
  }

  it('counts a message in the contact’s current minute, which then expires', async () => {
    const { upsert, rate } = at(1)
    await expect(rate).resolves.toBe('allow')
    const key = `telegram:42:${Math.floor(NOW / 60_000)}`
    expect(upsert).toHaveBeenCalledWith({
      where: { key },
      create: { key, expiresAt: new Date(Date.UTC(2026, 11, 30, 10, 1)) },
      update: { count: { increment: 1 } },
    })
  })

  it.each([
    [20, 'allow'],
    [21, 'notify'],
    [22, 'drop'],
  ])('message %i of a minute: %s', async (count, expected) => {
    await expect(at(count).rate).resolves.toBe(expected)
  })
})
