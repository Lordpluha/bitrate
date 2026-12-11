import { describe, expect, it } from 'vitest'
import { withLiveNotification } from './withLiveNotification'

const row = (id: string) => ({
  body: 'Night Signal',
  createdAt: new Date('2026-12-11T10:00:00Z'),
  id,
  payload: null,
  readAt: null,
  title: 'New release',
  type: 'NEW_RELEASE' as const,
  userId: 'u1',
})

const page = (pageNumber: number, ids: string[]) => ({
  data: ids.map(row),
  limit: 2,
  page: pageNumber,
  total: 5,
  unread: 1,
})

describe('withLiveNotification', () => {
  it('puts a new notification on top of the first page and keeps its size', () => {
    const next = withLiveNotification({
      page: page(1, ['a', 'b']),
      event: { notification: row('new'), unreadCount: 2 },
    })

    expect(next.data.map((item) => item.id)).toEqual(['new', 'a'])
    expect(next.total).toBe(6)
    expect(next.unread).toBe(2)
  })

  it('updates only the unread count on later pages', () => {
    const next = withLiveNotification({
      page: page(2, ['c', 'd']),
      event: { notification: row('new'), unreadCount: 2 },
    })

    expect(next.data.map((item) => item.id)).toEqual(['c', 'd'])
    expect(next.total).toBe(5)
    expect(next.unread).toBe(2)
  })

  it('does not repeat a notification the page already shows', () => {
    const next = withLiveNotification({
      page: page(1, ['a', 'b']),
      event: { notification: row('a'), unreadCount: 1 },
    })

    expect(next.data.map((item) => item.id)).toEqual(['a', 'b'])
    expect(next.total).toBe(5)
  })
})
