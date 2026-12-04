import { ACCOUNT_PURGE_JOB } from '@infra/queues/account-purge.queue'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import type { Job, Queue } from 'bullmq'
import { mockDeep } from 'jest-mock-extended'
import { AccountPurgeConsumer } from './account-purge.consumer'
import type { AccountPurgeService } from './account-purge.service'

const job = { name: ACCOUNT_PURGE_JOB } as Job

describe('AccountPurgeConsumer', () => {
  let prisma: PrismaMock
  const accounts = mockDeep<AccountPurgeService>()
  let consumer: AccountPurgeConsumer

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-12-30T00:00:00.000Z') })
    resetPrismaMock()
    accounts.purge.mockReset()
    accounts.purge.mockResolvedValue(true)
    prisma = prismaMock
    prisma.user.findMany.mockResolvedValue([{ id: 'a' }, { id: 'b' }] as never)
    consumer = new AccountPurgeConsumer(prisma, accounts, mockDeep<Queue>())
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  it('purges accounts deleted 29 days ago, so the sweep ends within the promised 30', async () => {
    await consumer.process(job)

    const where = { deletedAt: { lt: new Date('2026-12-01T00:00:00.000Z') } }
    expect(prisma.user.findMany).toHaveBeenCalledWith({ where, select: { id: true } })
    expect(accounts.purge).toHaveBeenCalledWith({ userId: 'a', where })
  })

  it('goes on after one account fails, then fails the job so it is visible', async () => {
    accounts.purge.mockRejectedValueOnce(new Error('boom'))

    await expect(consumer.process(job)).rejects.toThrow('1 accounts')
    expect(accounts.purge).toHaveBeenCalledTimes(2)
  })

  it('drops acceptance records three years after the account', async () => {
    await consumer.process(job)

    expect(prisma.legalAcceptance.deleteMany).toHaveBeenCalledWith({
      where: { accountDeletedAt: { lt: new Date('2023-12-30T00:00:00.000Z') } },
    })
  })
})
