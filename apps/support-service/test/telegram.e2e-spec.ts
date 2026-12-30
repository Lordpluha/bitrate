import request from 'supertest'
import { vi } from 'vitest'
import { PrismaService } from '../src/prisma/prisma.service.js'
import { startSupportApp } from './support-app.js'

const SECRET = 'e2e-telegram-secret'
const WAIT = { timeout: 10_000, interval: 50 }

/** Telegram from the webhook to the Bot API, whose calls are intercepted. */
describe('Telegram channel (e2e)', () => {
  let support: Awaited<ReturnType<typeof startSupportApp>>
  let prisma: PrismaService
  let sent: { chat_id: string; text: string }[]
  let chat = Date.now()

  beforeAll(async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'e2e-token-1234567890abcdefgh')
    vi.stubEnv('TELEGRAM_WEBHOOK_SECRET', SECRET)
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      sent.push(JSON.parse(String(init?.body)))
      return await Promise.resolve(new Response('{"ok":true}'))
    })
    support = await startSupportApp()
    prisma = support.app.get(PrismaService)
  })

  afterAll(async () => {
    await support?.app.close()
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  beforeEach(() => {
    sent = []
    chat += 1_000
  })

  const deliver = (updateId: number, text: string, secret = SECRET) =>
    request(support.publicUrl)
      .post('/api/v1/support/telegram/webhook')
      .set('x-telegram-bot-api-secret-token', secret)
      .send({
        update_id: updateId,
        message: { chat: { id: chat, type: 'private' }, from: { language_code: 'uk' }, text },
      })

  const conversationOf = () =>
    prisma.supportConversation.findUniqueOrThrow({
      where: { channel_externalId: { channel: 'TELEGRAM', externalId: String(chat) } },
      include: { messages: true },
    })

  it('answers a message once, however often Telegram delivers it', async () => {
    await deliver(chat, 'Привіт').expect(200)
    await deliver(chat, 'Привіт').expect(200)
    await vi.waitFor(() => expect(sent).toHaveLength(1), WAIT)
    expect(sent[0]?.chat_id).toBe(String(chat))

    // the next answer can only follow the repeat, since updates are taken in order
    await deliver(chat + 1, '/start').expect(200)
    await vi.waitFor(() => expect(sent).toHaveLength(2), WAIT)
    const { messages } = await conversationOf()
    expect(messages.map(({ role }) => role).sort()).toEqual(['ASSISTANT', 'USER'])
  })

  it('sends an operator’s reply to the contact', async () => {
    await deliver(chat, 'Hello').expect(200)
    await vi.waitFor(() => expect(sent).toHaveLength(1), WAIT)
    const { id } = await conversationOf()

    await request(support.internalUrl)
      .post(`/internal/support/conversations/${id}/messages`)
      .set('x-operator-id', '0b0f7c3e-7f0e-4c55-9f3c-0c7b7a1f9a11')
      .send({ text: 'We are **on it**' })
      .expect(200)

    await vi.waitFor(() => expect(sent).toHaveLength(2), WAIT)
    expect(sent[1]?.text).toContain('<b>on it</b>')
  })

  it('refuses a forged webhook', async () => {
    await deliver(chat, 'Hello', 'forged-secret-0000').expect(401)
  })
})
