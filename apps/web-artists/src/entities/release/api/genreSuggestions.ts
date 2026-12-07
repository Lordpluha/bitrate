import { clientFetchClient } from '@shared/api/fetchClient'
import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { genreSuggestionSchema } from '../model/genre'

const suggestionsSchema = z.array(genreSuggestionSchema)

/**
 * Genres the API suggests for one recording. Suggestions are optional hints: a failed read
 * shows nothing rather than an error, so it is not retried.
 */
export function useGenreSuggestions(releaseId: string, trackId: string) {
  return useQuery({
    queryKey: ['genre-suggestions', releaseId, trackId] as const,
    queryFn: ({ signal }) => getGenreSuggestions(releaseId, trackId, signal),
    retry: false,
  })
}

async function getGenreSuggestions(
  id: string,
  trackId: string,
  signal: AbortSignal,
) {
  const result = await clientFetchClient.GET(
    '/api/v1/artists/me/releases/{id}/tracks/{trackId}/genre-suggestions',
    { params: { path: { id, trackId } }, signal },
  )
  const parsed = suggestionsSchema.safeParse(result.data)
  if (!result.response.ok || !parsed.success)
    throw new Error('Genre suggestions unavailable')
  return parsed.data
}
