import { NotFoundException, UnauthorizedException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  conversation,
  events,
  setup,
  TELEGRAM_SECRET,
  update,
} from './__tests__/support-telegram.setup.js'
import { TelegramTurnBusyError } from './support-telegram.service.js'

const SECRET = TELEGRAM_SECRET
const body = (text: string) => ({
  update_id: 7,
  message: { chat: { id: 42, type: 'private' }, from: { language_code: 'uk' }, text },
})

describe('SupportTelegramService', () => {
  describe('accept (webhook)', () => {
    it('is off until the token and the secret are set', async () => {
      const { service } = setup({})
      await expect(service.accept(SECRET, body('hi'))).rejects.toBeInstanceOf(NotFoundException)
    })

    it('rejects a forged or missing secret without queueing anything', async () => {
      const { service, publisher } = setup()
      await expect(service.accept('forged-secret-0000', body('hi'))).rejects.toBeInstanceOf(
        UnauthorizedException,
      )
      await expect(service.accept(undefined, body('hi'))).rejects.toBeInstanceOf(
        UnauthorizedException,
      )
      expect(publisher.update).not.toHaveBeenCalled()
    })

    it('hands a private text message to the broker, and ignores the rest', async () => {
      const { service, publisher } = setup()
      await service.accept(SECRET, body('Привіт'))
      await service.accept(SECRET, {
        update_id: 8,
        message: { chat: { id: 1, type: 'group' }, text: 'x' },
      })

      expect(publisher.update.mock.calls).toEqual([
        [{ updateId: 7, chatId: '42', text: 'Привіт', languageCode: 'uk' }],
      ])
    })

    it('fails when the broker does not take the update, so Telegram repeats it', async () => {
      const { service, publisher } = setup()
      publisher.update.mockRejectedValue(new Error('broker down'))
      await expect(service.accept(SECRET, body('hi'))).rejects.toThrow('broker down')
    })
  })

  describe('handleUpdate', () => {
    beforeEach(() => {
      vi.clearAllMocks()
    })

    it('greets /start in the user’s language without a turn', async () => {
      const { service, sent, turns } = setup()
      await service.handleUpdate(update('/start'))

      expect(turns.run).not.toHaveBeenCalled()
      expect(sent()).toEqual([
        expect.objectContaining({
          chatId: '42',
          text: expect.stringContaining('Bitrate'),
          locale: 'uk',
        }),
      ])
    })

    it('runs the turn and stores the answer with its sources', async () => {
      const { service, sent, turns, conversations } = setup()
      turns.run.mockReturnValue(
        events([
          { type: 'citation', citation: { chunkId: 'k', title: 'Payouts', url: '/help/payouts' } },
          { type: 'text-delta', text: 'Payouts arrive ' },
          { type: 'text-delta', text: 'monthly.' },
          {
            type: 'done',
            outcome: 'answered',
            grounded: true,
            usage: { inputTokens: 1, outputTokens: 1 },
          },
        ]),
      )

      await service.handleUpdate(update('When are payouts?'))

      expect(conversations.forContact).toHaveBeenCalledWith('telegram', '42', 'uk')
      expect(turns.run).toHaveBeenCalledWith(conversation, 'When are payouts?')
      expect(sent()).toEqual([
        {
          chatId: '42',
          text: 'Payouts arrive monthly.',
          citations: [{ chunkId: 'k', title: 'Payouts', url: '/help/payouts' }],
          locale: 'uk',
        },
      ])
    })

    it('sends nothing while an operator holds the conversation', async () => {
      const { service, sent } = setup()
      await service.handleUpdate(update('Any news?'))
      expect(sent()).toEqual([])
    })

    it('notifies once over the rate limit, then drops silently', async () => {
      const { service, sent, turns, counter } = setup()
      counter.value = 20
      await service.handleUpdate(update('one more'))
      await service.handleUpdate({ ...update('and another'), updateId: 8 })

      expect(turns.run).not.toHaveBeenCalled()
      expect(sent()).toEqual([
        expect.objectContaining({ text: expect.stringContaining('хвилину') }),
      ])
    })

    it('retries later, before storing anything, while another turn holds the conversation', async () => {
      const { service, leases, turns, handled } = setup()
      leases.acquire.mockResolvedValueOnce(undefined)

      await expect(service.handleUpdate(update('hi'))).rejects.toBeInstanceOf(TelegramTurnBusyError)
      expect(turns.run).not.toHaveBeenCalled()
      expect(handled.size).toBe(0)
    })

    it('runs the turn of a repeated update only once', async () => {
      const { service, turns } = setup()
      await service.handleUpdate(update('hi'))
      await service.handleUpdate(update('hi'))
      expect(turns.run).toHaveBeenCalledTimes(1)
    })

    it('does not run a turn another delivery started in the meantime, and releases', async () => {
      const { service, turns, handled, leases, release } = setup()
      leases.acquire.mockImplementationOnce(() => {
        handled.add(7)
        return Promise.resolve(release)
      })
      await service.handleUpdate(update('hi'))
      expect(turns.run).not.toHaveBeenCalled()
      expect(release).toHaveBeenCalledTimes(1)
    })
  })
})
