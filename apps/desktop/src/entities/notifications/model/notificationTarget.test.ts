import { describe, expect, it } from 'vitest'
import type { Notification } from '../api/notificationsQuery'
import { notificationCategory } from './notificationCategory'
import { notificationHref } from './notificationHref'

const notification = (type: string, payload: Notification['payload'] = null): Notification => ({
  id: 'n1',
  type,
  title: 'Title',
  payload,
  createdAt: '2026-12-01T09:00:00.000Z',
})

describe('notificationCategory', () => {
  it.each([
    ['FOLLOW', 'followers'],
    ['FRIEND_REQUEST', 'followers'],
    ['FRIEND_ACCEPTED', 'followers'],
    ['NEW_RELEASE', 'releases'],
    ['PLAYLIST_UPDATE', 'playlists'],
    ['SYSTEM', 'other'],
    ['SOMETHING_NEW', 'other'],
  ])('puts %s under %s', (type, category) => {
    expect(notificationCategory(type)).toBe(category)
  })
})

describe('notificationHref', () => {
  it('opens the requests screen for a friend request', () => {
    expect(notificationHref(notification('FRIEND_REQUEST', { requestId: 'r1' }))).toBe(
      '/main/friends/requests',
    )
  })

  it('opens the album of a release, before its track', () => {
    expect(notificationHref(notification('NEW_RELEASE', { albumId: 'a 1', trackId: 't1' }))).toBe(
      '/main/album/a%201',
    )
  })

  it('opens the profile of whoever acted', () => {
    expect(notificationHref(notification('FOLLOW', { actorUsername: 'jonah' }))).toBe(
      '/main/user/jonah',
    )
  })

  it('has no target when the payload names none', () => {
    expect(notificationHref(notification('SYSTEM'))).toBeNull()
    expect(notificationHref(notification('FOLLOW', { actorUsername: 42 }))).toBeNull()
  })
})
