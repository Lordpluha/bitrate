'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { clientFetchClient } from '@/shared/api/client'
import { ensureOkResponse } from '@/shared/api/errors'
import { apiQueryKeys } from '@/shared/api/queryKeys'

export type SaveTastePickerInput = { artistIds: string[]; genreIds: string[] }

/** Saves the picked genres, follows the picked artists and refreshes the feed. */
export const useSaveTastePicker = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: SaveTastePickerInput) => {
      const { response } = await clientFetchClient.PUT(
        '/api/v1/me/taste/picker',
        { body },
      )
      ensureOkResponse(response, 'Failed to save your taste')
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: apiQueryKeys.me.tastePickerAll,
        }),
        queryClient.invalidateQueries({
          queryKey: apiQueryKeys.discovery.feed,
        }),
        queryClient.invalidateQueries({
          queryKey: apiQueryKeys.artists.following,
        }),
      ]),
  })
}
