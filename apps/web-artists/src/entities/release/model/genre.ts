import type { ApiSchemas } from '@bitrate/contracts'
import { z } from 'zod'

/** Genres per recording the API accepts; more would dilute genre browse. */
export const MAX_RECORDING_GENRES = 3

export const genreOptionSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
}) satisfies z.ZodType<ApiSchemas['GenreOptionEntity']>

export type GenreOption = z.infer<typeof genreOptionSchema>

/** Why a genre is suggested; the API lists the strongest evidence first. */
const genreSuggestionSources = [
  'FILE_TAG',
  'AUDIO_ANALYSIS',
  'RELEASE',
  'ARTIST_HISTORY',
] as const satisfies readonly ApiSchemas['GenreSuggestionSource'][]

export const genreSuggestionSchema = z.object({
  genre: genreOptionSchema,
  source: z.enum(genreSuggestionSources),
}) satisfies z.ZodType<ApiSchemas['GenreSuggestionEntity']>

export type GenreSuggestion = z.infer<typeof genreSuggestionSchema>
