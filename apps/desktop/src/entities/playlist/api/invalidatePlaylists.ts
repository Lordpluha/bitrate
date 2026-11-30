import type { QueryClient } from '@tanstack/react-query'

/** Refreshes every cached playlist view after one of them changed. */
export const invalidatePlaylists = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: ['playlists'] })
