import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  useNotificationPreferences,
  useNotifications,
} from './useNotifications'
import {
  artistId,
  notificationList,
  notificationsKey,
  preferences,
  preferencesKey,
  renderNotificationHook,
  respond,
} from './useNotifications.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

async function loadList() {
  const rendered = renderNotificationHook(() => useNotifications(artistId))
  await waitFor(() => expect(rendered.result.current.isPending).toBe(false))
  return rendered
}

async function loadPreferences() {
  const rendered = renderNotificationHook(() =>
    useNotificationPreferences(artistId),
  )
  await waitFor(() => expect(rendered.result.current.isPending).toBe(false))
  return rendered
}

describe('useNotifications', () => {
  it('loads the list and caches it under the artist notifications key', async () => {
    respond('GET', 200, notificationList)
    const { result, queryClient } = await loadList()

    expect(result.current.data).toEqual(notificationList)
    expect(queryClient.getQueryData(notificationsKey)).toEqual(notificationList)
    expect(clientFetchClient.GET).toHaveBeenCalledWith(
      '/api/v1/artists/me/notifications',
      { signal: expect.any(AbortSignal) },
    )
  })

  it('fails when the API refuses, even with a valid body', async () => {
    respond('GET', 500, notificationList)
    const { result } = await loadList()

    expect(result.current.error?.message).toBe('notifications.error.load')
  })

  it('fails when the body is not a notification list', async () => {
    respond('GET', 200, { data: 'nope' })
    const { result } = await loadList()

    expect(result.current.error?.message).toBe('notifications.error.load')
  })
})

describe('useNotificationPreferences', () => {
  it('loads preferences and caches them under the preferences key', async () => {
    respond('GET', 200, preferences)
    const { result, queryClient } = await loadPreferences()

    expect(result.current.data).toEqual(preferences)
    expect(queryClient.getQueryData(preferencesKey)).toEqual(preferences)
    expect(clientFetchClient.GET).toHaveBeenCalledWith(
      '/api/v1/artists/me/notifications/preferences',
      { signal: expect.any(AbortSignal) },
    )
  })

  it('fails when the API refuses, even with valid preferences', async () => {
    respond('GET', 500, preferences)
    const { result } = await loadPreferences()

    expect(result.current.error?.message).toBe(
      'notifications.error.loadSettings',
    )
  })

  it('fails when the body is not preferences', async () => {
    respond('GET', 200, { mutedInApp: 'REVIEW' })
    const { result } = await loadPreferences()

    expect(result.current.error?.message).toBe(
      'notifications.error.loadSettings',
    )
  })
})
