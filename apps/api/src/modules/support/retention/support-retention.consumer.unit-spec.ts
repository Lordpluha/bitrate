import type { PrismaService } from '@infra/prisma/prisma.service'
import {
  SUPPORT_RETENTION_EVERY_MS,
  SUPPORT_RETENTION_JOB,
  SUPPORT_RETENTION_SCHEDULER_ID,
} from '@infra/queues/support-retention.queue'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import type { Job, Queue } from 'bullmq'
import type { ConversationPurger } from './purge-expired-conversations'
import { SupportRetentionConsumer } from './support-retention.consumer'

type DeleteMany = ConversationPurger['supportConversation']['deleteMany']

describe('SupportRetentionConsumer', () => {
  let deleteMany: jest.Mock<DeleteMany>
  let upsertJobScheduler: jest.Mock<(...args: unknown[]) => Promise<unknown>>
  let consumer: SupportRetentionConsumer

  beforeEach(() => {
    deleteMany = jest.fn<DeleteMany>(() => Promise.resolve({ count: 0 }))
    upsertJobScheduler = jest.fn<(...args: unknown[]) => Promise<unknown>>(async () => ({}))
    consumer = new SupportRetentionConsumer(
      { supportConversation: { deleteMany } } as unknown as PrismaService,
      { upsertJobScheduler } as unknown as Queue,
    )
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('schedules the purge on start, keeping a bounded job history', async () => {
    await consumer.onModuleInit()

    expect(upsertJobScheduler).toHaveBeenCalledWith(
      SUPPORT_RETENTION_SCHEDULER_ID,
      { every: SUPPORT_RETENTION_EVERY_MS },
      { name: SUPPORT_RETENTION_JOB, opts: { removeOnComplete: 100, removeOnFail: 500 } },
    )
  })

  it('purges expired conversations and reports how many went', async () => {
    deleteMany.mockResolvedValue({ count: 3 })

    await consumer.process({ name: SUPPORT_RETENTION_JOB } as Job)

    expect(deleteMany).toHaveBeenCalledTimes(1)
    expect(Logger.prototype.log).toHaveBeenCalledWith(expect.stringContaining('3'))
    expect(Logger.prototype.warn).not.toHaveBeenCalled()
  })

  it('stays quiet when nothing expired', async () => {
    await consumer.process({ name: SUPPORT_RETENTION_JOB } as Job)

    expect(deleteMany).toHaveBeenCalledTimes(1)
    expect(Logger.prototype.log).not.toHaveBeenCalled()
  })

  it('ignores a job it does not know, with a warning', async () => {
    await consumer.process({ name: 'purge-everything' } as Job)

    expect(deleteMany).not.toHaveBeenCalled()
    expect(Logger.prototype.warn).toHaveBeenCalledWith(expect.stringContaining('purge-everything'))
  })
})
