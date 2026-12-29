import type { TelegramSendJob, TelegramUpdateJob } from '@infra/queues/support-telegram.queue'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import type { Job } from 'bullmq'
import { SupportTelegramConsumer } from './support-telegram.consumer'
import type { SupportTelegramService } from './support-telegram.service'
import type { TelegramSender } from './telegram-sender.service'

const updateData: TelegramUpdateJob = { updateId: 7, chatId: '42', text: 'hi' }
const sendData: TelegramSendJob = { chatId: '42', text: 'hello', citations: [], locale: 'en' }

const job = (name: string, data: TelegramUpdateJob | TelegramSendJob) =>
  ({ name, data }) as Job<TelegramUpdateJob | TelegramSendJob>

describe('SupportTelegramConsumer', () => {
  let handleUpdate: jest.Mock<SupportTelegramService['handleUpdate']>
  let send: jest.Mock<TelegramSender['send']>
  let consumer: SupportTelegramConsumer

  beforeEach(() => {
    handleUpdate = jest.fn<SupportTelegramService['handleUpdate']>(async () => undefined)
    send = jest.fn<TelegramSender['send']>(async () => undefined)
    consumer = new SupportTelegramConsumer(
      { handleUpdate } as unknown as SupportTelegramService,
      { send } as unknown as TelegramSender,
    )
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('runs the turn for an update job', async () => {
    await consumer.process(job('update', updateData))

    expect(handleUpdate).toHaveBeenCalledWith(updateData)
    expect(send).not.toHaveBeenCalled()
    expect(Logger.prototype.warn).not.toHaveBeenCalled()
  })

  it('sends the reply for a send job', async () => {
    await consumer.process(job('send', sendData))

    expect(send).toHaveBeenCalledWith(sendData)
    expect(handleUpdate).not.toHaveBeenCalled()
    expect(Logger.prototype.warn).not.toHaveBeenCalled()
  })

  it('passes on a failed turn so the job retries', async () => {
    handleUpdate.mockRejectedValue(new Error('busy'))

    await expect(consumer.process(job('update', updateData))).rejects.toThrow('busy')
  })

  it.each([
    ['an update job carrying a reply', 'update', sendData],
    ['a send job carrying an update', 'send', updateData],
    ['an unknown job with update data', 'other', updateData],
    ['an unknown job with reply data', 'other', sendData],
  ])('ignores %s, with a warning', async (_label, name, data) => {
    await consumer.process(job(name, data))

    expect(handleUpdate).not.toHaveBeenCalled()
    expect(send).not.toHaveBeenCalled()
    expect(Logger.prototype.warn).toHaveBeenCalledWith(expect.stringContaining(name))
  })
})
