import { Logger, NotFoundException } from '@nestjs/common'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAX_SUPPORT_MESSAGE_CHARS } from '../chat/support-limits.js'
import {
  conversation,
  events,
  setup,
  TELEGRAM_SECRET,
  update,
} from './__tests__/support-telegram.setup.js'

const SECRET = TELEGRAM_SECRET
const body = { update_id: 7, message: { chat: { id: 42, type: 'private' }, text: 'hi' } }

describe('SupportTelegramService edges', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([
    ['only the secret is set', { TELEGRAM_WEBHOOK_SECRET: SECRET }],
    ['only the token is set', { TELEGRAM_BOT_TOKEN: 'token-1234567890abcdefgh' }],
  ])('is off when %s', async (_label, env) => {
    const { service, publisher } = setup(env)
    await expect(service.accept(SECRET, body)).rejects.toBeInstanceOf(NotFoundException)
    expect(publisher.update).not.toHaveBeenCalled()
  })

  it('greets /start with arguments, without sources', async () => {
    const { service, sent, turns } = setup()
    await service.handleUpdate(update('/start ref-123'))

    expect(turns.run).not.toHaveBeenCalled()
    expect(sent()).toEqual([expect.objectContaining({ citations: [] })])
  })

  it.each(['/starter', 'please /start'])('treats %s as a question', async (text) => {
    const { service, turns } = setup()
    await service.handleUpdate(update(text))
    expect(turns.run).toHaveBeenCalledWith(conversation, text)
  })

  it('sends the rate-limit notice without sources', async () => {
    const { service, sent, counter } = setup()
    counter.value = 20
    await service.handleUpdate(update('one more'))

    expect(sent()).toEqual([expect.objectContaining({ citations: [] })])
  })

  it('cuts a long message to the turn limit', async () => {
    const { service, turns } = setup()
    await service.handleUpdate(update('a'.repeat(MAX_SUPPORT_MESSAGE_CHARS + 500)))
    expect(turns.run).toHaveBeenCalledWith(conversation, 'a'.repeat(MAX_SUPPORT_MESSAGE_CHARS))
  })

  it('sends an answer without sources when the turn cites none', async () => {
    const { service, sent, turns } = setup()
    turns.run.mockReturnValue(events([{ type: 'text-delta', text: 'Hello.' }]))
    await service.handleUpdate(update('hi'))

    expect(sent()).toEqual([expect.objectContaining({ text: 'Hello.', citations: [] })])
  })

  it('sends nothing for a whitespace-only answer', async () => {
    const { service, sent, turns } = setup()
    turns.run.mockReturnValue(events([{ type: 'text-delta', text: '  \n ' }]))
    await service.handleUpdate(update('hi'))
    expect(sent()).toEqual([])
  })

  it('releases the conversation after the turn', async () => {
    const { service, release } = setup()
    await service.handleUpdate(update('hi'))
    expect(release).toHaveBeenCalledTimes(1)
  })

  it('logs a failed turn without its text, and still releases the conversation', async () => {
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined)
    const { service, release, turns } = setup()
    turns.run.mockImplementation(() => {
      throw new Error('model down')
    })

    await expect(service.handleUpdate(update('secret question'))).resolves.toBeUndefined()
    expect(error).toHaveBeenCalledWith(expect.stringContaining('c-1'))
    expect(error).not.toHaveBeenCalledWith(expect.stringContaining('secret question'))
    expect(release).toHaveBeenCalledTimes(1)
  })
})
