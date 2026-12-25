import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { sendTelegramMessage, TelegramApiError } from './telegram-bot-api'

describe('TelegramApiError', () => {
  it.each([
    [400, true],
    [403, true],
    [429, false],
    [500, false],
  ])('treats status %i as permanent: %s', (status, permanent) => {
    expect(new TelegramApiError(status).permanent).toBe(permanent)
  })
})

describe('sendTelegramMessage', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  function mockFetch(status: number) {
    return jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => new Response('{"ok":true}', { status }))
  }

  it('posts JSON HTML without a link preview', async () => {
    const fetch = mockFetch(200)

    await sendTelegramMessage('token-1', '42', '<b>hi</b>')

    const [url, init] = fetch.mock.calls[0] ?? []
    expect(String(url)).toBe('https://api.telegram.org/bottoken-1/sendMessage')
    expect(init?.method).toBe('POST')
    expect(init?.headers).toEqual({ 'content-type': 'application/json' })
    expect(JSON.parse(String(init?.body))).toEqual({
      chat_id: '42',
      text: '<b>hi</b>',
      parse_mode: 'HTML',
      link_preview_options: { is_disabled: true },
    })
  })

  it('throws the status, never the URL, when the Bot API refuses', async () => {
    mockFetch(403)

    const error = await sendTelegramMessage('token-1', '42', 'x').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(TelegramApiError)
    expect((error as TelegramApiError).status).toBe(403)
    expect((error as TelegramApiError).message).not.toContain('token-1')
  })
})
