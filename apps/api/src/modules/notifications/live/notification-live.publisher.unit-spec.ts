import type { RealtimePublisher } from '@infra/realtime'
import { describe, expect, it, jest } from '@jest/globals'
import type { Notification } from '@prisma/client'
import { NotificationLivePublisher } from './notification-live.publisher'

const setup = () => {
  const publish = jest.fn(async (_channel: string, _message: unknown) => undefined)
  const live = new NotificationLivePublisher({ publish } as unknown as RealtimePublisher)
  return { live, publish }
}

describe('NotificationLivePublisher', () => {
  it("sends every new row to its own listener's channel", async () => {
    const { live, publish } = setup()
    const rows = [
      { id: 'n1', userId: 'u1' },
      { id: 'n2', userId: 'u2' },
    ] as Notification[]

    await live.created(rows)

    expect(publish).toHaveBeenCalledWith('realtime:user:u1:notifications', {
      type: 'notification',
      notification: rows[0],
    })
    expect(publish).toHaveBeenCalledWith('realtime:user:u2:notifications', {
      type: 'notification',
      notification: rows[1],
    })
  })

  it('publishes nothing when a job created no rows', async () => {
    const { live, publish } = setup()

    await live.created([])

    expect(publish).not.toHaveBeenCalled()
  })

  it('hints an unread-count change without a row', async () => {
    const { live, publish } = setup()

    await live.unreadChanged('u1')

    expect(publish).toHaveBeenCalledWith('realtime:user:u1:notifications', { type: 'unread' })
  })
})
