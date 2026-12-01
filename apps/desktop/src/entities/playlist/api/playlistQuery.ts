import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { playlistDetailSchema } from '@/shared/api/schemas/playlist'

/** A playlist with its owner and tracks (404 for a missing or someone else's private one). */
export const playlistQuery = (id: string) =>
  queryOptions({
    queryKey: ['playlists', 'by-id', id] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/playlists/{id}', { params: { path: { id } } })
      return parseResult(result, playlistDetailSchema)
    },
  })
