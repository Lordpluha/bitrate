import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'

/** Deletes the whole listening history; every history list then reloads empty. */
export const useClearHistory = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      unwrap(await apiClient.DELETE('/api/v1/history'))
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['history'] }),
  })
}
