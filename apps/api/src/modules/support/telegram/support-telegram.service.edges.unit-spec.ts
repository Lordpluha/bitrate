import type { SupportEvent } from '@bitrate/support-core'
import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { Logger, NotFoundException } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import type { Queue } from 'bullmq'
import type { Redis } from 'ioredis'
import type { SupportConversationRow } from '../chat/support-conversation-row'
import type { SupportConversationsService } from '../chat/support-conversations.service'
import { MAX_SUPPORT_MESSAGE_CHARS } from '../chat/support-limits'
import type { SupportTurnService } from '../chat/support-turn.service'
import { SupportTelegramService } from './support-telegram.service'

jest.mock('../knowledge/load-support-core', () => ({
  loadSupportCore: async () => jest.requireActual('@bitrate/support-core'),
}))

const SECRET = 'telegram-secret-123'
const update = (text: string) => ({ updateId: 7, chatId: '42', text, languageCode: 'uk' })
const body = { update_id: 7, message: { chat: { id: 42, type: 'private' }, text: 'hi' } }

const conversation: SupportConversationRow = {
  id: 'c-1',
  audience: 'listener',
  locale: 'uk',
  channel: 'telegram',
  state: 'bot',
  inputTokens: 0,
  outputTokens: 0,
}

async function* events(list: SupportEvent[]): AsyncGenerator<SupportEvent> {
  yield* list
}

function setup(
  env: Record<string, string | undefined> = {
    TELEGRAM_BOT_TOKEN: 'token-1234567890abcdefgh',
    TELEGRAM_WEBHOOK_SECRET: SECRET,
  },
) {
  const queue = { add: jest.fn(async (..._args: unknown[]) => ({})) }
  const redis = {
    incr: jest.fn(async () => 1),
    expire: jest.fn(async () => 1),
    set: jest.fn(async () => 'OK' as const),
    eval: jest.fn(async (..._args: unknown[]) => 1),
  }
  const conversations = { forContact: jest.fn(async (..._args: unknown[]) => conversation) }
  const turns = { run: jest.fn((..._args: unknown[]) => events([])) }
  const config = { get: (key: string) => env[key] }
  const service = new SupportTelegramService(
    config as unknown as ConfigService,
    conversations as unknown as SupportConversationsService,
    turns as unknown as SupportTurnService,
    redis as unknown as Redis,
    queue as unknown as Queue,
  )
  return { service, queue, redis, turns }
}

const sent = (queue: ReturnType<typeof setup>['queue']) =>
  queue.add.mock.calls.filter(([name]) => name === 'send').map(([, data]) => data)

describe('SupportTelegramService edges', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it.each([
    ['only the secret is set', { TELEGRAM_WEBHOOK_SECRET: SECRET }],
    ['only the token is set', { TELEGRAM_BOT_TOKEN: 'token-1234567890abcdefgh' }],
  ])('is off when %s', async (_label, env) => {
    const { service, queue } = setup(env)
    await expect(service.accept(SECRET, body)).rejects.toBeInstanceOf(NotFoundException)
    expect(queue.add).not.toHaveBeenCalled()
  })

  it('greets /start with arguments, without sources', async () => {
    const { service, queue, turns } = setup()
    await service.handleUpdate(update('/start ref-123'))

    expect(turns.run).not.toHaveBeenCalled()
    expect(sent(queue)).toEqual([expect.objectContaining({ citations: [] })])
  })

  it.each(['/starter', 'please /start'])('treats %s as a question', async (text) => {
    const { service, turns } = setup()
    await service.handleUpdate(update(text))
    expect(turns.run).toHaveBeenCalledWith(conversation, text)
  })

  it('sends the rate-limit notice without sources', async () => {
    const { service, queue, redis } = setup()
    redis.incr.mockResolvedValue(21)
    await service.handleUpdate(update('one more'))

    expect(sent(queue)).toEqual([expect.objectContaining({ citations: [] })])
  })

  it('cuts a long message to the turn limit', async () => {
    const { service, turns } = setup()
    await service.handleUpdate(update('a'.repeat(MAX_SUPPORT_MESSAGE_CHARS + 500)))
    expect(turns.run).toHaveBeenCalledWith(conversation, 'a'.repeat(MAX_SUPPORT_MESSAGE_CHARS))
  })

  it('sends an answer without sources when the turn cites none', async () => {
    const { service, queue, turns } = setup()
    turns.run.mockReturnValue(events([{ type: 'text-delta', text: 'Hello.' }]))
    await service.handleUpdate(update('hi'))

    expect(sent(queue)).toEqual([expect.objectContaining({ text: 'Hello.', citations: [] })])
  })

  it('sends nothing for a whitespace-only answer', async () => {
    const { service, queue, turns } = setup()
    turns.run.mockReturnValue(events([{ type: 'text-delta', text: '  \n ' }]))
    await service.handleUpdate(update('hi'))
    expect(sent(queue)).toEqual([])
  })

  it('releases the conversation after the turn', async () => {
    const { service, redis } = setup()
    await service.handleUpdate(update('hi'))
    expect(redis.eval).toHaveBeenCalledTimes(1)
  })

  it('logs a failed turn without its text, and still releases the conversation', async () => {
    const error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined)
    const { service, redis, turns } = setup()
    turns.run.mockImplementation(() => {
      throw new Error('model down')
    })

    await expect(service.handleUpdate(update('secret question'))).resolves.toBeUndefined()
    expect(error).toHaveBeenCalledWith(expect.stringContaining('c-1'))
    expect(error).not.toHaveBeenCalledWith(expect.stringContaining('secret question'))
    expect(redis.eval).toHaveBeenCalledTimes(1)
  })
})
