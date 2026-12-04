import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import type { ApiSchema } from '@/shared/api/types'
import { settingsQuery, settingsSchema } from './settingsQuery'

/** Any subset of the settings, as the API accepts them. */
export type SettingsChange = ApiSchema<'UpdateSettingsDto'>

/**
 * Saves a change to one or more settings. The switch moves at once; the server's answer then
 * replaces it, and a failure puts the previous value back.
 */
export const useUpdateSettings = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (change: SettingsChange) =>
      parseResult(await apiClient.PUT('/api/v1/me/settings', { body: change }), settingsSchema),
    onMutate: async (change) => {
      await queryClient.cancelQueries({ queryKey: settingsQuery.queryKey })
      const previous = queryClient.getQueryData(settingsQuery.queryKey)
      if (previous) queryClient.setQueryData(settingsQuery.queryKey, { ...previous, ...change })
      return { previous }
    },
    onError: (_error, _change, context) => {
      if (context?.previous) queryClient.setQueryData(settingsQuery.queryKey, context.previous)
    },
    onSuccess: (settings) => queryClient.setQueryData(settingsQuery.queryKey, settings),
  })
}
