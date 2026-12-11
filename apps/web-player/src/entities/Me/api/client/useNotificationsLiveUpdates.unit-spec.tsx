import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ServerEventHandlers } from '@/shared/api/client/serverEvents'
import { apiQueryKeys } from '@/shared/api/queryKeys'
import { useNotificationsLiveUpdates } from './useNotificationsLiveUpdates'

const stream = vi.hoisted(() => ({
  handlers: {} as ServerEventHandlers,
  stop: vi.fn(),
  subscribe: vi.fn(),
}))
vi.mock('@/shared/api/client/serverEvents', () => ({
  subscribeServerEvents: (input: { handlers: ServerEventHandlers }) => {
    stream.subscribe(input)
    stream.handlers = input.handlers
    return stream.stop
  },
}))

const FIRST_PAGE = apiQueryKeys.me.notifications(1, 20)
const row = (id: string) => ({
  body: 'ana started following you',
  createdAt: '2026-12-11T10:00:00.000Z',
  id,
  payload: null,
  readAt: null,
  title: 'New follower',
  type: 'FOLLOW',
  userId: 'u1',
})

const setup = (enabled = true) => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(FIRST_PAGE, {
    data: [],
    limit: 20,
    page: 1,
    total: 0,
    unread: 0,
  })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const hook = renderHook(() => useNotificationsLiveUpdates({ enabled }), {
    wrapper,
  })
  return { hook, queryClient }
}

describe('useNotificationsLiveUpdates', () => {
  beforeEach(() => {
    stream.subscribe.mockClear()
    stream.stop.mockClear()
  })

  it('opens no stream for a signed-out visitor', () => {
    setup(false)

    expect(stream.subscribe).not.toHaveBeenCalled()
  })

  it('shows a new notification and the unread count at once', () => {
    const { queryClient } = setup()

    stream.handlers.notification?.({ notification: row('n1'), unreadCount: 1 })

    const page = queryClient.getQueryData<{
      data: { id: string }[]
      unread: number
    }>(FIRST_PAGE)
    expect(page?.data.map((item) => item.id)).toEqual(['n1'])
    expect(page?.unread).toBe(1)
  })

  it('re-reads the list when the count on connect differs from the cache', () => {
    const { queryClient } = setup()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')

    stream.handlers.ready?.({ unreadCount: 0 })
    expect(invalidate).not.toHaveBeenCalled()

    stream.handlers.ready?.({ unreadCount: 4 })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: apiQueryKeys.me.notificationsAll,
    })
  })

  it('re-reads the list when notifications were read in another tab', () => {
    const { queryClient } = setup()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')

    stream.handlers.unread?.({ unreadCount: 0 })

    expect(invalidate).toHaveBeenCalledWith({
      queryKey: apiQueryKeys.me.notificationsAll,
    })
  })

  it('closes the stream on unmount', () => {
    const { hook } = setup()

    hook.unmount()

    expect(stream.stop).toHaveBeenCalled()
  })
})
