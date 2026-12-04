import { AUDIT_RETENTION_JOB } from '@infra/queues/audit-retention.queue'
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
  })

  it('deletes audit rows older than twelve months', async () => {
    const consumer = new AuditRetentionConsumer(prismaMock, mockDeep<Queue>())

    await consumer.process({ name: AUDIT_RETENTION_JOB } as Job)

    expect(prismaMock.auditLog.deleteMany).toHaveBeenCalledWith({
      where: { createdAt: { lt: new Date('2025-12-04T00:00:00.000Z') } },
    })
  })
})
