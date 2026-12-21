import {
  AUDIT_RETENTION_EVERY_MS,
  AUDIT_RETENTION_JOB,
  AUDIT_RETENTION_SCHEDULER_ID,
} from '@infra/queues/audit-retention.queue'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import type { Job, Queue } from 'bullmq'
import { mockDeep } from 'jest-mock-extended'
import { AuditRetentionConsumer } from './audit-retention.consumer'

describe('AuditRetentionConsumer', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-12-04T00:00:00.000Z') })
    resetPrismaMock()
    prismaMock.auditLog.deleteMany.mockResolvedValue({ count: 1 })
  })
  afterEach(() => {
    jest.useRealTimers()
    jest.restoreAllMocks()
  })

  const spyLog = (consumer: AuditRetentionConsumer) => {
    const logger = Reflect.get(consumer, 'logger') as {
      log: (...args: unknown[]) => void
      warn: (...args: unknown[]) => void
    }
    return {
      log: jest.spyOn(logger, 'log').mockImplementation(() => undefined),
      warn: jest.spyOn(logger, 'warn').mockImplementation(() => undefined),
    }
  }

  it('deletes audit rows older than twelve months', async () => {
    const consumer = new AuditRetentionConsumer(prismaMock, mockDeep<Queue>())

    await consumer.process({ name: AUDIT_RETENTION_JOB } as Job)

    expect(prismaMock.auditLog.deleteMany).toHaveBeenCalledWith({
      where: { createdAt: { lt: new Date('2025-12-04T00:00:00.000Z') } },
    })
  })

  it('registers one daily purge schedule with bounded job history', async () => {
    const queue = mockDeep<Queue>()
    const consumer = new AuditRetentionConsumer(prismaMock, queue)

    await consumer.onModuleInit()

    expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
      AUDIT_RETENTION_SCHEDULER_ID,
      { every: AUDIT_RETENTION_EVERY_MS },
      { name: AUDIT_RETENTION_JOB, opts: { removeOnComplete: 30, removeOnFail: 100 } },
    )
  })

  it('ignores jobs with an unknown name without deleting anything', async () => {
    const consumer = new AuditRetentionConsumer(prismaMock, mockDeep<Queue>())
    const { warn } = spyLog(consumer)

    await consumer.process({ name: 'other' } as Job)

    expect(prismaMock.auditLog.deleteMany).not.toHaveBeenCalled()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('other'))
  })

  it('reports how many rows were deleted', async () => {
    prismaMock.auditLog.deleteMany.mockResolvedValue({ count: 3 })
    const consumer = new AuditRetentionConsumer(prismaMock, mockDeep<Queue>())
    const { log } = spyLog(consumer)

    await consumer.process({ name: AUDIT_RETENTION_JOB } as Job)

    expect(log).toHaveBeenCalledWith(expect.stringContaining('3'))
  })

  it('stays silent when nothing expired', async () => {
    prismaMock.auditLog.deleteMany.mockResolvedValue({ count: 0 })
    const consumer = new AuditRetentionConsumer(prismaMock, mockDeep<Queue>())
    const { log } = spyLog(consumer)

    await consumer.process({ name: AUDIT_RETENTION_JOB } as Job)

    expect(log).not.toHaveBeenCalled()
  })
})
