import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'

/** Every friendship change: send, accept, decline, cancel a request, or unfriend. */
export const useFriendActions = () => {
  const queryClient = useQueryClient()
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ['social'] })

  const send = useMutation({
    mutationFn: async (userId: string) => {
      unwrap(
        await apiClient.POST('/api/v1/users/{id}/friend-request', {
          params: { path: { id: userId } },
        }),
      )
    },
    onSuccess,
  })
  const accept = useMutation({
    mutationFn: async (requestId: string) => {
      const params = { params: { path: { id: requestId } } }
      unwrap(await apiClient.POST('/api/v1/friend-requests/{id}/accept', params))
    },
    onSuccess,
  })
  const decline = useMutation({
    mutationFn: async (requestId: string) => {
      const params = { params: { path: { id: requestId } } }
      unwrap(await apiClient.POST('/api/v1/friend-requests/{id}/decline', params))
    },
    onSuccess,
  })
  const cancel = useMutation({
    mutationFn: async (requestId: string) => {
      unwrap(
        await apiClient.DELETE('/api/v1/friend-requests/{id}', {
          params: { path: { id: requestId } },
        }),
      )
    },
    onSuccess,
  })
  const remove = useMutation({
    mutationFn: async (userId: string) => {
      unwrap(
        await apiClient.DELETE('/api/v1/me/friends/{userId}', { params: { path: { userId } } }),
      )
    },
    onSuccess,
  })

  return { send, accept, decline, cancel, remove }
}
