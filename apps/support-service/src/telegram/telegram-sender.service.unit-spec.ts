import { Logger } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Env } from '../config/env.schema.js'
import { TelegramSender } from './telegram-sender.service.js'

const TOKEN = 'token-1234567890abcdefgh'
const sender = (token: string | undefined) =>
  new TelegramSender({ get: () => token } as unknown as ConfigService<Env, true>)

function mockFetch(status = 200) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => new Response('{"ok":true}', { status }))
}

describe('TelegramSender', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sends the answer as Telegram HTML with its sources', async () => {
    const fetch = mockFetch()
    await sender(TOKEN).send({
      chatId: '42',
      text: 'Payouts arrive **monthly**.',
      citations: [{ chunkId: 'k', title: 'Payouts', url: 'https://bitrate.fm/help/payouts' }],
      locale: 'en',
    })

    const [url, init] = fetch.mock.calls[0] ?? []
    expect(String(url)).toBe(`https://api.telegram.org/bot${TOKEN}/sendMessage`)
    const payload = JSON.parse(String(init?.body))
    expect(payload).toMatchObject({ chat_id: '42', parse_mode: 'HTML' })
    expect(payload.text).toContain('<b>monthly</b>')
    expect(JSON.stringify(fetch.mock.calls.map(([, i]) => i?.body))).toContain('Payouts')
  })

  it('splits a long answer into parts within Telegram’s limit', async () => {
    const fetch = mockFetch()
    const paragraph = 'word '.repeat(700).trim()
    await sender(TOKEN).send({
      chatId: '42',
      text: `${paragraph}\n\n${paragraph}`,
      citations: [],
      locale: 'en',
    })

    expect(fetch.mock.calls.length).toBeGreaterThan(1)
    for (const [, init] of fetch.mock.calls) {
      expect(JSON.parse(String(init?.body)).text.length).toBeLessThanOrEqual(4000)
    }
  })

  it('gives up on a user who blocked the bot instead of retrying', async () => {
    mockFetch(403)
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
    await sender(TOKEN).send({ chatId: '42', text: 'Hi', citations: [], locale: 'en' })
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('403'))
  })

  it('lets a server error retry', async () => {
    mockFetch(502)
    const error = await sender(TOKEN)
      .send({ chatId: '42', text: 'Hi', citations: [], locale: 'en' })
      .catch((e: unknown) => e)
    expect(error).toBeInstanceOf(Error)
    expect(String(error)).not.toContain(TOKEN)
  })

  it('does not retry without a bot token', async () => {
    const fetch = mockFetch()
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined)
    await sender(undefined).send({ chatId: '42', text: 'Hi', citations: [], locale: 'en' })
    expect(error).toHaveBeenCalledTimes(1)
    expect(fetch).not.toHaveBeenCalled()
  })
})
