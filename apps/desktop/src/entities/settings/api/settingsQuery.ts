import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'

export const STREAMING_QUALITIES = ['automatic', 'low', 'normal', 'high', 'very-high'] as const

/** Account settings the API stores; theme and language also live locally for instant start-up. */
export const settingsSchema = z.object({
  language: z.string().nullish(),
  streamingQuality: z.enum(STREAMING_QUALITIES),
  normalizeVolume: z.boolean(),
  autoplay: z.boolean(),
  explicitContent: z.boolean(),
  privateSession: z.boolean(),
  showListeningActivity: z.boolean(),
  followersVisible: z.boolean(),
  publicPlaylistsOnProfile: z.boolean(),
})

export type Settings = z.infer<typeof settingsSchema>

export const settingsQuery = queryOptions({
  queryKey: ['settings'] as const,
  queryFn: async () => parseResult(await apiClient.GET('/api/v1/me/settings'), settingsSchema),
})
