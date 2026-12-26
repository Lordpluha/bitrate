import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { NotificationsProducer } from '@bitrate/notification-client'
import { MAX_FOLLOWERS_PER_EVENT } from '@bitrate/notification-contracts'
import { ConfigService } from '@nestjs/config'
import { JwtService, type JwtSignOptions } from '@nestjs/jwt'
import { type ClientProxy, ClientProxyFactory, Transport } from '@nestjs/microservices'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { Test } from '@nestjs/testing'
import { connect } from 'amqplib'
import request from 'supertest'
import { vi } from 'vitest'
import { USER_ACCESS_COOKIE } from '../src/auth/user-auth.guard.js'
import type { Env } from '../src/config/env.schema.js'
import { consumerOptions, deadLetterQueue } from '../src/config/rabbitmq.config.js'
import { configureApp } from '../src/configure-app.js'
import { declareDeadLetterQueue } from '../src/dead-letter-queue.js'
import { NotificationModule } from '../src/notification.module.js'
import { NotificationService } from '../src/notification.service.js'
import { PrismaService } from '../src/prisma/prisma.service.js'

const LIST = '/api/v1/me/notifications'
/** Longer than the queue's first retry delay. */
const RETRY_TIMEOUT_MS = 20_000

/**
 * The whole service, from the API's producer to the HTTP answer. Needs the broker and a migrated
 * database (README, "Check"). The exchange, the queue and the users are new in every run.
 */
describe('notifications-service (e2e)', () => {
  const exchange = `e2e-${randomUUID()}`
  const ana = { id: randomUUID(), username: 'ana' }
  let app: NestExpressApplication
  let broker: ClientProxy
  let producer: NotificationsProducer
  let url: string
  let queue: string
  let owner: string

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [NotificationModule] }).compile()
    app = module.createNestApplication<NestExpressApplication>({ logger: false })
    configureApp(app)
    url = app.get<ConfigService<Env, true>>(ConfigService).get('RABBITMQ_URL', { infer: true })
    queue = exchange
    const { transport, options } = consumerOptions(url, { queue, prefetchCount: 10 })
    app.connectMicroservice({ transport, options: { ...options, exchange } })
    await declareDeadLetterQueue(url, queue)
    await app.startAllMicroservices()
    await app.init()
    broker = ClientProxyFactory.create({
      transport: Transport.RMQ,
      options: { urls: [url], exchange, wildcards: true, persistent: true },
    })
    producer = new NotificationsProducer(broker)
  })

  afterAll(async () => {
    await broker?.close()
    await app?.close()
    const connection = await connect(url)
    const channel = await connection.createChannel()
    await channel.deleteQueue(queue)
    await channel.deleteQueue(deadLetterQueue(queue))
    await channel.deleteExchange(exchange)
    await connection.close()
  })

  beforeEach(() => {
    owner = randomUUID()
  })

  afterEach(() => vi.restoreAllMocks())

  const token = (claims: object = {}, options: JwtSignOptions = {}) =>
    app.get(JwtService).sign({ sub: owner, type: 'user', ...claims }, options)
  const list = (value = token()) =>
    request(app.getHttpServer()).get(LIST).set('Cookie', `${USER_ACCESS_COOKIE}=${value}`)
  const put = (path: string) =>
    request(app.getHttpServer())
      .put(`${LIST}/${path}`)
      .set('Cookie', `${USER_ACCESS_COOKIE}=${token()}`)
  const waitForTotal = (total: number, timeout = 5_000) =>
    vi.waitFor(async () => expect((await stored()).length).toBe(total), { timeout, interval: 50 })
  const stored = () => app.get(PrismaService).notification.findMany({ where: { userId: owner } })
  /** Resolves once everything published before it was handled: events are taken in order. */
  const drained = async () => {
    const [previous, sentinel] = [owner, randomUUID()]
    await producer.followed({ follower: ana, followingId: sentinel })
    owner = sentinel
    await waitForTotal(1)
    owner = previous
  }

  it('turns an event into one notification of its owner, however often it comes', async () => {
    await producer.followed({ follower: ana, followingId: owner })
    await producer.followed({ follower: ana, followingId: owner })
    await waitForTotal(1)
    await drained()

    const { body } = await list().expect(200)
    expect(body).toMatchObject({ total: 1, unread: 1, page: 1, limit: 20 })
    expect(body.data[0]).toMatchObject({
      type: 'FOLLOW',
      body: 'ana started following you',
      payload: { actorId: ana.id, actorUsername: 'ana' },
      readAt: null,
    })
    expect(body.data[0]).not.toHaveProperty('dedupeKey')
  })

  it('notifies of a new follow once the previous notification is read', async () => {
    await producer.followed({ follower: ana, followingId: owner })
    await waitForTotal(1)
    await put('read-all').expect(204)
    await producer.followed({ follower: ana, followingId: owner })
    await waitForTotal(2)

    expect((await list()).body).toMatchObject({ total: 2, unread: 1 })
  })

  it('does not let anyone read or mark the notifications of someone else', async () => {
    await producer.followed({ follower: ana, followingId: owner })
    await waitForTotal(1)
    const [row] = await stored()
    owner = randomUUID()

    expect((await list()).body).toMatchObject({ data: [], total: 0 })
    await put(`${row?.id}/read`).expect(404)
  })

  it('reaches every follower of a release that needs more than one event', async () => {
    const followerIds = Array.from({ length: MAX_FOLLOWERS_PER_EVENT + 1 }, () => randomUUID())
    const release = { id: randomUUID(), title: 'Night' }
    await producer.releasePublished({
      artist: ana,
      album: release,
      firstTrack: { id: randomUUID(), title: 'Dawn' },
      followerIds,
    })
    const where = { userId: { in: followerIds } }
    const { notification } = app.get(PrismaService)

    await vi.waitFor(async () => expect(await notification.count({ where })).toBe(1_001), {
      timeout: 10_000,
    })
    await notification.deleteMany({ where })
  })

  it('removes everything of a purged account', async () => {
    await producer.followed({ follower: ana, followingId: owner })
    await waitForTotal(1)
    await producer.userPurged({ userId: owner })
    await waitForTotal(0)
  })

  it(
    'tries an event again after a failure',
    async () => {
      const notify = vi
        .spyOn(app.get(NotificationService), 'notifyFollow')
        .mockRejectedValueOnce(new Error('database is down'))
      await producer.followed({ follower: ana, followingId: owner })
      await waitForTotal(1, RETRY_TIMEOUT_MS)

      expect(notify).toHaveBeenCalledTimes(2)
    },
    RETRY_TIMEOUT_MS,
  )

  it('moves an invalid event to the DLQ at once', async () => {
    broker.emit('user.followed', { v: 1, followingId: owner })
    const connection = await connect(url)
    const channel = await connection.createChannel()
    const message = await vi.waitFor(
      async () => {
        const got = await channel.get(deadLetterQueue(queue), { noAck: true })
        if (!got) throw new Error('the DLQ is empty')
        return got
      },
      { timeout: 10_000 },
    )
    await connection.close()

    expect(JSON.parse(message.content.toString()).data).toEqual({ v: 1, followingId: owner })
  })

  describe('access', () => {
    it('refuses a request without a token', async () => {
      await request(app.getHttpServer()).get(LIST).expect(401)
    })

    it.each<[string, () => string]>([
      ['of an artist', () => token({ type: 'artist' })],
      ['signed with another secret', () => token({}, { secret: 'another-secret' })],
      ['older than an access token', () => token({ iat: Math.floor(Date.now() / 1000) - 3_600 })],
      ['signed with another algorithm', () => token({}, { algorithm: 'HS512' })],
    ])('refuses a token %s', async (_case, make) => {
      await list(make()).expect(401)
    })

    it('allows the web player to call it, and no other site', async () => {
      const allowed = await list().set('Origin', 'http://localhost:3001')
      const denied = await list().set('Origin', 'https://evil.example')

      expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:3001')
      expect(denied.headers['access-control-allow-origin']).toBeUndefined()
    })

    it('keeps the metrics behind their token', async () => {
      const metrics = () => request(app.getHttpServer()).get('/metrics')
      await metrics().expect(401)
      const { text } = await metrics()
        .set('Authorization', `Bearer ${process.env.METRICS_TOKEN}`)
        .expect(200)

      expect(text).toContain('bitrate_notifications_events_total{event="user.followed"')
    })
  })

  describe('import-from-api.sql', () => {
    const run = (rows: (string | null)[][]) =>
      execFileSync('psql', [process.env.DATABASE_URL, '-f', 'prisma/import-from-api.sql'], {
        input: rows.map((row) => `${row.map((v) => v ?? '\\N').join('\t')}\n`).join(''),
        stdio: ['pipe', 'pipe', 'pipe'],
      })
    const created = '2026-12-01 10:00:00'
    const row = (id: string, readAt: string | null = null) => {
      const payload = JSON.stringify({ actorId: ana.id, actorUsername: 'ana' })
      return [id, owner, 'FOLLOW', 'New follower', 'ana follows you', payload, readAt, created]
    }

    it('copies old rows once, keeps their ids and picks up later reads', async () => {
      const [first, duplicate] = [randomUUID(), randomUUID()].sort() as [string, string]
      run([row(first), row(duplicate)])
      run([row(first, '2026-12-02 10:00:00'), row(duplicate)])

      const rows = (await stored()).sort((a, b) => a.id.localeCompare(b.id))
      expect(rows.map(({ id }) => id)).toEqual([first, duplicate])
      expect(rows.map(({ readAt }) => readAt?.toISOString() ?? null)).toEqual([
        '2026-12-02T10:00:00.000Z',
        null,
      ])
    })

    it('stops a copied unread follow from being notified again', async () => {
      run([row(randomUUID())])
      await producer.followed({ follower: ana, followingId: owner })
      await drained()

      expect(await stored()).toHaveLength(1)
    })
  })
})
