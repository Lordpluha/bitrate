import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'
import { notificationsQuery } from './notificationsQuery'

/** Marks one notification read, or all of them. */
export const useMarkNotificationsRead = () => {
  const queryClient = useQueryClient()
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: notificationsQuery.queryKey })

  const markOne = useMutation({
    mutationFn: async (id: string) => {
      unwrap(
        await apiClient.PUT('/api/v1/me/notifications/{id}/read', { params: { path: { id } } }),
      )
    },
    onSuccess,
  })
  const markAll = useMutation({
    mutationFn: async () => {
      unwrap(await apiClient.PUT('/api/v1/me/notifications/read-all'))
    },
    onSuccess,
  })

  return { markOne, markAll }
}
