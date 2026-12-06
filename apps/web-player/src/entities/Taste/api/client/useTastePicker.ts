'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { tastePickerSchema } from '@/entities/Taste/api/client/tastePicker.schemas'
import { clientFetchClient } from '@/shared/api/client'
import { ensureOkResponse } from '@/shared/api/errors'
import { apiQueryKeys } from '@/shared/api/queryKeys'

type UseTastePickerInput = {
  /** Slugs of the genres picked so far; the artists offered follow them. */
  genres?: readonly string[]
  enabled?: boolean
}

/** The genres and artists to pick from, and what the listener already chose. */
export const useTastePicker = ({
  enabled = true,
  genres = [],
}: UseTastePickerInput = {}) =>
  useQuery({
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const query = genres.length > 0 ? { genres: genres.join(',') } : {}
      const { data, response } = await clientFetchClient.GET(
        '/api/v1/me/taste/picker',
        { params: { query } },
      )
      ensureOkResponse(response, 'Failed to load the taste picker')
      return tastePickerSchema.parse(data)
    },
    queryKey: apiQueryKeys.me.tastePicker(genres),
  })
