'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { clientFetchClient } from '@/shared/api/client'
import { ensureOkResponse } from '@/shared/api/errors'
import { apiQueryKeys } from '@/shared/api/queryKeys'

/** Marks the picker skipped so it is not offered again after sign-in. */
export const useSkipTastePicker = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { response } = await clientFetchClient.POST(
        '/api/v1/me/taste/picker/skip',
      )
      ensureOkResponse(response, 'Failed to skip the taste picker')
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: apiQueryKeys.me.tastePickerAll,
      }),
  })
}
