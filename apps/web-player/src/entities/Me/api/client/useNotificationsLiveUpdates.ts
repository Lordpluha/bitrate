'use client'

import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import type { z } from 'zod'
import type { notificationsSchema } from '@/entities/Me/api/client/me.schemas'
import {
  notificationEventSchema,
  unreadEventSchema,
} from '@/entities/Me/api/client/notificationEvents.schemas'
import { withLiveNotification } from '@/entities/Me/lib/withLiveNotification'
import { subscribeServerEvents } from '@/shared/api/client/serverEvents'
import { apiQueryKeys } from '@/shared/api/queryKeys'

type NotificationsPage = z.infer<typeof notificationsSchema>

const STREAM_PATH = '/api/v1/me/notifications/stream'
const KEY = apiQueryKeys.me.notificationsAll

/** A cache handler's input: the client to update and the event's parsed JSON. */
interface LiveEventInput {
  queryClient: QueryClient
  data: unknown
}

const refetch = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: KEY })

/** On (re)connect: anything missed while offline shows up as a different unread count. */
const onReady = ({ queryClient, data }: LiveEventInput) => {
  const parsed = unreadEventSchema.safeParse(data)
  if (!parsed.success) return
  const stale = queryClient
    .getQueriesData<NotificationsPage>({ queryKey: KEY })
    .some(([, page]) => page && page.unread !== parsed.data.unreadCount)
  if (stale) void refetch(queryClient)
}

/**
 * A new row goes on top of the cached first page. Later pages shifted by one row, so every
 * page is marked stale (without refetching) and re-read the next time it is shown.
 */
const onNotification = ({ queryClient, data }: LiveEventInput) => {
  const parsed = notificationEventSchema.safeParse(data)
  if (!parsed.success) return void refetch(queryClient)
  queryClient.setQueriesData<NotificationsPage>({ queryKey: KEY }, (page) =>
    page ? withLiveNotification({ page, event: parsed.data }) : page,
  )
  void queryClient.invalidateQueries({ queryKey: KEY, refetchType: 'none' })
}

/** Input for {@link useNotificationsLiveUpdates}. */
export interface UseNotificationsLiveUpdatesInput {
  /** Whether a listener is signed in; the stream stays closed otherwise. */
  enabled: boolean
}

/**
 * Keeps the listener's notification queries live from the API's event stream while `enabled`
 * (signed in): new notifications appear at once and the unread badge follows reads made in
 * other tabs. Mount it once per page.
 */
export function useNotificationsLiveUpdates({
  enabled,
}: UseNotificationsLiveUpdatesInput) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!enabled) return
    return subscribeServerEvents({
      path: STREAM_PATH,
      handlers: {
        ready: (data) => onReady({ queryClient, data }),
        notification: (data) => onNotification({ queryClient, data }),
        unread: () => void refetch(queryClient),
      },
    })
  }, [enabled, queryClient])
}
