import { describe, expect, it } from '@jest/globals'
import { parseTelegramUpdate } from './parse-telegram-update'

describe('parseTelegramUpdate without a sender', () => {
  it('takes a private message that has no `from`, without a language', () => {
    const body = { update_id: 3, message: { chat: { id: 42, type: 'private' }, text: 'hi' } }

    expect(parseTelegramUpdate(body)).toEqual({ updateId: 3, chatId: '42', text: 'hi' })
  })
})
