import { describe, expect, it, jest } from '@jest/globals'
import type { CallHandler, ExecutionContext } from '@nestjs/common'
import { firstValueFrom, of, throwError } from 'rxjs'
import { AnnounceUnreadChangeInterceptor } from './announce-unread-change.interceptor'
import type { NotificationLivePublisher } from './notification-live.publisher'

const contextFor = (user?: { id: string }) =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as unknown as ExecutionContext

const setup = () => {
  const live = { unreadChanged: jest.fn(async (_userId: string) => undefined) }
  const interceptor = new AnnounceUnreadChangeInterceptor(
    live as unknown as NotificationLivePublisher,
  )
  return { interceptor, live }
}

describe('AnnounceUnreadChangeInterceptor', () => {
  it('announces the change once the route succeeded and keeps its result', async () => {
    const { interceptor, live } = setup()
    const next: CallHandler = { handle: () => of('done') }

    const result = await firstValueFrom(interceptor.intercept(contextFor({ id: 'u1' }), next))

    expect(result).toBe('done')
    expect(live.unreadChanged).toHaveBeenCalledWith('u1')
  })

  it('announces nothing when the route failed', async () => {
    const { interceptor, live } = setup()
    const next: CallHandler = { handle: () => throwError(() => new Error('not found')) }

    await expect(
      firstValueFrom(interceptor.intercept(contextFor({ id: 'u1' }), next)),
    ).rejects.toThrow('not found')
    expect(live.unreadChanged).not.toHaveBeenCalled()
  })

  it('announces nothing without a signed-in listener', async () => {
    const { interceptor, live } = setup()
    const next: CallHandler = { handle: () => of(undefined) }

    await firstValueFrom(interceptor.intercept(contextFor(), next), { defaultValue: undefined })

    expect(live.unreadChanged).not.toHaveBeenCalled()
  })
})
