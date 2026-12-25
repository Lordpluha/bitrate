import {
  ACCOUNT_PURGE_EVERY_MS,
  ACCOUNT_PURGE_JOB,
  ACCOUNT_PURGE_SCHEDULER_ID,
} from '@infra/queues/account-purge.queue'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import type { Job, Queue } from 'bullmq'
import { mockDeep } from 'jest-mock-extended'
import { AccountPurgeConsumer } from './account-purge.consumer'
import type { AccountPurgeService } from './account-purge.service'

const job = { name: ACCOUNT_PURGE_JOB } as Job

describe('AccountPurgeConsumer', () => {
  let prisma: PrismaMock
  const accounts = mockDeep<AccountPurgeService>()
  const queue = mockDeep<Queue>()
  let consumer: AccountPurgeConsumer

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-12-30T00:00:00.000Z') })
    resetPrismaMock()
    accounts.purge.mockReset()
    accounts.purge.mockResolvedValue(true)
    prisma = prismaMock
    prisma.user.findMany.mockResolvedValue([{ id: 'a' }, { id: 'b' }] as never)
    queue.upsertJobScheduler.mockReset()
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined)
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined)
    consumer = new AccountPurgeConsumer(prisma, accounts, queue)
  })
  afterEach(() => {
    jest.restoreAllMocks()
    jest.useRealTimers()
  })

  it('registers one recurring sweep that keeps a bounded job history', async () => {
    await consumer.onModuleInit()

    expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
      ACCOUNT_PURGE_SCHEDULER_ID,
      { every: ACCOUNT_PURGE_EVERY_MS },
      { name: ACCOUNT_PURGE_JOB, opts: { removeOnComplete: 100, removeOnFail: 500 } },
    )
  })

  it('ignores a job with another name without touching any account', async () => {
    await expect(consumer.process({ name: 'other' } as Job)).resolves.toBeUndefined()

    expect(Logger.prototype.warn).toHaveBeenCalledTimes(1)
    expect(prisma.user.findMany).not.toHaveBeenCalled()
    expect(accounts.purge).not.toHaveBeenCalled()
    expect(prisma.legalAcceptance.deleteMany).not.toHaveBeenCalled()
  })

  it('reports how many accounts it deleted', async () => {
    await consumer.process(job)

    expect(Logger.prototype.log).toHaveBeenCalledWith('Permanently deleted 2 accounts')
  })

  it('counts only accounts that were actually deleted', async () => {
    accounts.purge.mockResolvedValueOnce(false)

    await consumer.process(job)

    expect(Logger.prototype.log).toHaveBeenCalledWith('Permanently deleted 1 accounts')
  })

  it('stays quiet when no account was deleted', async () => {
    accounts.purge.mockResolvedValue(false)

    await consumer.process(job)

    expect(Logger.prototype.log).not.toHaveBeenCalled()
  })

  it('logs which account could not be purged', async () => {
    const error = new Error('boom')
    accounts.purge.mockRejectedValueOnce(error)

    await expect(consumer.process(job)).rejects.toThrow('1 accounts')
    expect(Logger.prototype.error).toHaveBeenCalledWith('Could not purge account a', error)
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
