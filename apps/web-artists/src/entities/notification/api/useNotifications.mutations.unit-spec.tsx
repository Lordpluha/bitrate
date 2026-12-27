import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  useMarkNotificationsSeen,
  useSaveNotificationPreferences,
} from './useNotifications'
import {
  artistId,
  failNetwork,
  notificationList,
  notificationsKey,
  otherArtistKey,
  preferences,
  preferencesKey,
  renderNotificationHook,
  respond,
} from './useNotifications.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

async function markSeen() {
  const rendered = renderNotificationHook(() =>
    useMarkNotificationsSeen(artistId),
  )
  rendered.queryClient.setQueryData(notificationsKey, notificationList)
  rendered.queryClient.setQueryData(otherArtistKey, notificationList)
  rendered.result.current.mutate()
  await waitFor(() =>
    expect(rendered.result.current.status).toMatch(/^(success|error)$/),
  )
  return rendered
}

async function save() {
  const rendered = renderNotificationHook(() =>
    useSaveNotificationPreferences(artistId),
  )
  rendered.queryClient.setQueryData(notificationsKey, notificationList)
  rendered.queryClient.setQueryData(otherArtistKey, notificationList)
  rendered.result.current.mutate(preferences)
  await waitFor(() =>
    expect(rendered.result.current.status).toMatch(/^(success|error)$/),
  )
  return rendered
}

describe('useMarkNotificationsSeen', () => {
  it('marks everything read and refreshes only this artist list', async () => {
    respond('POST', 204, undefined)
    const { result, queryClient } = await markSeen()

    expect(result.current.isSuccess).toBe(true)
    expect(clientFetchClient.POST).toHaveBeenCalledWith(
      '/api/v1/artists/me/notifications/seen',
      {},
    )
    expect(queryClient.getQueryState(notificationsKey)?.isInvalidated).toBe(
      true,
    )
    expect(queryClient.getQueryState(otherArtistKey)?.isInvalidated).toBe(false)
  })

  it('fails once without retrying when the API refuses', async () => {
    respond('POST', 500, undefined)
    const { result, queryClient } = await markSeen()

    expect(result.current.error?.message).toBe('notifications.error.markRead')
    expect(clientFetchClient.POST).toHaveBeenCalledOnce()
    expect(queryClient.getQueryState(notificationsKey)?.isInvalidated).toBe(
      false,
    )
  })

  it('reports a lost request as a read failure', async () => {
    failNetwork('POST')
    const { result } = await markSeen()

    expect(result.current.error?.message).toBe('notifications.error.markRead')
  })
})

describe('useSaveNotificationPreferences', () => {
  it('saves, caches the stored preferences and refreshes this artist center', async () => {
    respond('PUT', 200, { mutedInApp: ['DELIVERY', 'TASKS'] })
    const { result, queryClient } = await save()

    const stored = { mutedInApp: ['DELIVERY'] }
    expect(result.current.data).toEqual(stored)
    expect(queryClient.getQueryData(preferencesKey)).toEqual(stored)
    expect(clientFetchClient.PUT).toHaveBeenCalledWith(
      '/api/v1/artists/me/notifications/preferences',
      { body: preferences, signal: expect.any(AbortSignal) },
    )
    expect(queryClient.getQueryState(notificationsKey)?.isInvalidated).toBe(
      true,
    )
    expect(queryClient.getQueryState(otherArtistKey)?.isInvalidated).toBe(false)
  })

  it('fails once without retrying when the API refuses a valid body', async () => {
    respond('PUT', 500, preferences)
    const { result, queryClient } = await save()

    expect(result.current.error?.message).toBe(
      'notifications.error.saveSettings',
    )
    expect(clientFetchClient.PUT).toHaveBeenCalledOnce()
    expect(queryClient.getQueryData(preferencesKey)).toBeUndefined()
  })

  it('fails when the saved body is not preferences', async () => {
    respond('PUT', 200, { mutedInApp: 'REVIEW' })
    const { result } = await save()

    expect(result.current.error?.message).toBe(
      'notifications.error.saveSettings',
    )
  })

  it('reports a lost request as a save failure', async () => {
    failNetwork('PUT')
    const { result } = await save()

    expect(result.current.error?.message).toBe(
      'notifications.error.saveSettings',
    )
  })
})
