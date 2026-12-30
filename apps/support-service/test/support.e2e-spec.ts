import { randomUUID } from 'node:crypto'
import { NOTIFICATION_EVENTS, NOTIFICATIONS_EXCHANGE } from '@bitrate/notification-contracts'
import { type ClientProxy, ClientProxyFactory, Transport } from '@nestjs/microservices'
import { lastValueFrom } from 'rxjs'
import request from 'supertest'
import { vi } from 'vitest'
import { PrismaService } from '../src/prisma/prisma.service.js'
import { startSupportApp } from './support-app.js'

const PATH = '/api/v1/support/conversations'
const INBOX = '/internal/support/conversations'

/**
 * The web chat and the operator inbox. No model is configured, so every turn takes the "assistant
 * unavailable" path: deterministic, and what production does when the keys or the budget run out.
 * Needs the broker and a migrated database (README, "Check").
 */
describe('support-service (e2e)', () => {
  let support: Awaited<ReturnType<typeof startSupportApp>>
  let prisma: PrismaService

  beforeAll(async () => {
    support = await startSupportApp()
    prisma = support.app.get(PrismaService)
  })

  afterAll(async () => {
    await support?.app.close()
  })

  let guests = 0

  /** Each guest writes from their own address: one address may start only a few conversations. */
  async function startGuest() {
    guests += 1
    const res = await request(support.publicUrl)
      .post(PATH)
      .set('X-Forwarded-For', `203.0.113.${guests}`)
      .send({ audience: 'listener', locale: 'uk' })
      .expect(201)
    return { id: res.body.conversation.id as string, token: res.body.token as string }
  }

  const send = (id: string, text: string, token = '') =>
    request(support.publicUrl)
      .post(`${PATH}/${id}/messages`)
      .set('x-support-token', token)
      .send({ text })
      .buffer(true)
      .parse((res, done) => {
        // supertest does not collect a text/event-stream body by itself
        let body = ''
        res.on('data', (chunk: Buffer) => {
          body += chunk.toString()
        })
        res.on('end', () => done(null, body))
      })

  it('streams a handoff to a guest and shows the conversation to its token only', async () => {
    const { id, token } = await startGuest()

    const res = await send(id, 'Як видалити акаунт?', token).expect(200)

    expect(res.headers['content-type']).toContain('text/event-stream')
    expect(res.headers['x-accel-buffering']).toBe('no')
    expect(res.body).toContain(
      'event: state\ndata: {"state":"waiting_operator","reason":"assistant_unavailable"}',
    )
    expect(res.body).toContain('event: done\ndata: {"outcome":"handed-off","grounded":false}')
    const view = await request(support.publicUrl)
      .get(`${PATH}/${id}`)
      .set('x-support-token', token)
      .expect(200)
    expect(view.body).toMatchObject({ locale: 'uk', state: 'waiting_operator' })
    await request(support.publicUrl).get(`${PATH}/${id}`).expect(404)
  })

  it('refuses a second message while a turn runs', async () => {
    const { id, token } = await startGuest()
    await prisma.lease.create({
      data: { key: `turn:${id}`, owner: randomUUID(), expiresAt: new Date(Date.now() + 60_000) },
    })
    await send(id, 'Hello', token).expect(409)
  })

  it('rejects empty and oversized messages before any work', async () => {
    const { id, token } = await startGuest()
    await send(id, '   ', token).expect(400)
    await send(id, 'x'.repeat(2_001), token).expect(400)
    expect(await prisma.supportMessage.count({ where: { conversationId: id } })).toBe(0)
  })

  describe('a signed-in listener', () => {
    const start = async (cookie: string) => {
      const res = await request(support.publicUrl)
        .post(PATH)
        .set('Cookie', cookie)
        .send({ audience: 'listener' })
        .expect(201)
      return res.body as { conversation: { id: string }; token?: string }
    }

    it('owns the conversation without a token, and nobody else opens it', async () => {
      const cookie = support.cookieOf()
      const { conversation, token } = await start(cookie)
      expect(token).toBeUndefined()
      const get = (as: string) =>
        request(support.publicUrl).get(`${PATH}/${conversation.id}`).set('Cookie', as)
      await get(cookie).expect(200)
      await get(support.cookieOf()).expect(404)
    })

    it('is a guest with an artist token, an expired one or a refresh token', async () => {
      const old = Math.floor(Date.now() / 1000) - 3_600
      const cookies = [
        support.cookieOf(randomUUID(), { type: 'artist' }),
        support.cookieOf(randomUUID(), {}, { expiresIn: '-1s' }),
        support.cookieOf(randomUUID(), { iat: old }, { expiresIn: '7d' }),
      ]
      for (const cookie of cookies) expect((await start(cookie)).token).toBeDefined()
    })

    it('loses the conversations when the API purges the account', async () => {
      const [userId, other] = [randomUUID(), randomUUID()]
      await start(support.cookieOf(userId))
      const kept = await start(support.cookieOf(other))
      const broker: ClientProxy = ClientProxyFactory.create({
        transport: Transport.RMQ,
        options: {
          urls: [process.env.RABBITMQ_URL],
          exchange: NOTIFICATIONS_EXCHANGE,
          wildcards: true,
          persistent: true,
        },
      })

      await lastValueFrom(broker.emit(NOTIFICATION_EVENTS.USER_PURGED, { v: 1, userId }), {
        defaultValue: undefined,
      })

      await vi.waitFor(
        async () => expect(await prisma.supportConversation.count({ where: { userId } })).toBe(0),
        { timeout: 5_000 },
      )
      expect(await prisma.supportConversation.count({ where: { id: kept.conversation.id } })).toBe(
        1,
      )
      await broker.close()
    })
  })

  describe('the operator inbox', () => {
    const operator = randomUUID()

    it('exists on the internal port only, and that port serves nothing else', async () => {
      await request(support.publicUrl).get(INBOX).expect(404)
      await request(support.publicUrl).get('/INTERNAL/support/conversations').expect(404)
      await request(support.publicUrl).get(`/api${INBOX}`).expect(404)
      await request(support.internalUrl).get(INBOX).expect(200)
      await request(support.internalUrl).get('/health/live').expect(404)
      await request(support.internalUrl).post(PATH).send({ audience: 'listener' }).expect(404)
    })

    it('answers a handed-off conversation and resolves it', async () => {
      const { id, token } = await startGuest()
      await send(id, 'Hello', token).expect(200)

      const list = await request(support.internalUrl).get(INBOX).query({ status: 'open' })
      expect(list.body.data.map((item: { id: string }) => item.id)).toContain(id)
      await request(support.internalUrl)
        .post(`${INBOX}/${id}/messages`)
        .send({ text: 'On it' })
        .expect(400)
      const reply = await request(support.internalUrl)
        .post(`${INBOX}/${id}/messages`)
        .set('x-operator-id', operator)
        .send({ text: 'On it' })
        .expect(200)
      expect(reply.body).toMatchObject({ state: 'operator', lastMessage: { role: 'operator' } })
      const resolved = await request(support.internalUrl)
        .post(`${INBOX}/${id}/resolve`)
        .set('x-operator-id', operator)
        .expect(200)
      expect(resolved.body).toMatchObject({ state: 'resolved', ticket: { status: 'resolved' } })
    })

    it('lists the questions the assistant could not answer', async () => {
      const { id, token } = await startGuest()
      await send(id, 'Where is my payout?', token).expect(200)
      const gaps = await request(support.internalUrl)
        .get('/internal/support/knowledge-gaps')
        .query({ outcome: 'handed-off', limit: 100 })
        .expect(200)
      expect(gaps.body.data).toContainEqual(
        expect.objectContaining({ conversationId: id, question: 'Where is my payout?' }),
      )
    })
  })
})
