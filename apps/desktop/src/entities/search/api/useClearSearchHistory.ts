import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'
import { searchHistoryQuery } from './searchHistoryQuery'

/** Forgets every recent search. */
export const useClearSearchHistory = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      unwrap(await apiClient.DELETE('/api/v1/search/history'))
    },
    onSuccess: () => queryClient.setQueryData(searchHistoryQuery.queryKey, []),
  })
}
