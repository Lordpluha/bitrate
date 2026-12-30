import { Logger } from '@nestjs/common'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MetricsService } from '../metrics/metrics.service.js'
import type { PrismaService } from '../prisma/prisma.service.js'
import { TelegramOutboxRelay } from './telegram-outbox-relay.service.js'
import type { TelegramPublisher } from './telegram-publisher.js'

type Row = { id: string; payload: unknown; attempts: number; availableAt: Date; createdAt: Date }

const message = (text: string) => ({ chatId: '42', text, citations: [], locale: 'en' })

function setup(texts: string[]) {
  const now = new Date()
  let rows: Row[] = texts.map((text) => ({
    id: text,
    payload: message(text),
    attempts: 0,
    availableAt: now,
    createdAt: now,
  }))
  const telegramOutbox = {
    findFirst: async ({ where }: { where?: { availableAt: { lte: Date } } }) =>
      rows.find((row) => !where || row.availableAt <= where.availableAt.lte) ?? null,
    updateMany: ({ where, data }: { where: { id: string }; data: { availableAt: Date } }) => {
      rows = rows.map((row) =>
        row.id === where.id ? { ...row, availableAt: data.availableAt } : row,
      )
      return Promise.resolve({ count: 1 })
    },
    deleteMany: ({ where }: { where: { id: string } }) => {
      rows = rows.filter((row) => row.id !== where.id)
      return Promise.resolve()
    },
  }
  const send = vi.fn<TelegramPublisher['send']>(async () => undefined)
  const relay = new TelegramOutboxRelay(
    { telegramOutbox } as unknown as PrismaService,
    { send } as unknown as TelegramPublisher,
    { setOutboxAge: vi.fn() } as unknown as MetricsService,
  )
  return { relay, send, left: () => rows.map(({ id }) => id) }
}

describe('TelegramOutboxRelay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('publishes the stored messages in order and removes them', async () => {
    const { relay, send, left } = setup(['first', 'second'])
    relay.onApplicationBootstrap()
    await vi.advanceTimersByTimeAsync(0)
    expect(send.mock.calls.map(([{ text }]) => text)).toEqual(['first', 'second'])
    expect(left()).toEqual([])
    await relay.onModuleDestroy()
  })

  it('keeps a message the broker refused and repeats it later', async () => {
    const { relay, send, left } = setup(['only'])
    send.mockRejectedValueOnce(new Error('broker down'))
    relay.onApplicationBootstrap()
    await vi.advanceTimersByTimeAsync(5_000)
    expect(send).toHaveBeenCalledTimes(1)
    expect(left()).toEqual(['only'])

    await vi.advanceTimersByTimeAsync(30_000)

    expect(send).toHaveBeenCalledTimes(2)
    expect(left()).toEqual([])
    await relay.onModuleDestroy()
  })
})
