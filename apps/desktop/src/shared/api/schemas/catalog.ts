import { z } from 'zod'
import { artistRefSchema, mediaField } from './common'

/** A track as every endpoint returns it; `artist` is present only where the API embeds it. */
export const trackSchema = z.object({
  id: z.string(),
  title: z.string(),
  cover: mediaField,
  artistId: z.string(),
  duration: z.number().nullish(),
  lyrics: z.string().nullish(),
  explicit: z.boolean().optional(),
  trackNumber: z.number().nullish(),
  discNumber: z.number().nullish(),
  artist: artistRefSchema.optional(),
  plays: z.number().optional(),
})

export type Track = z.infer<typeof trackSchema>

export const ALBUM_TYPES = ['ALBUM', 'SINGLE', 'EP', 'COMPILATION'] as const

export const albumSchema = z.object({
  id: z.string(),
  title: z.string(),
  cover: mediaField,
  artistId: z.string(),
  description: z.string().nullish(),
  releaseDate: z.string().nullish(),
  type: z.enum(ALBUM_TYPES).optional(),
  totalTracks: z.number().optional(),
  label: z.string().nullish(),
  copyright: z.string().nullish(),
  tracks: z.array(trackSchema).optional(),
  artist: artistRefSchema.optional(),
})

export type Album = z.infer<typeof albumSchema>

/** A full artist profile. */
export const artistSchema = z.object({
  id: z.string(),
  username: z.string(),
  bio: z.string().nullish(),
  avatar: mediaField,
  backgroundImage: mediaField,
  verified: z.boolean().optional(),
  monthlyListeners: z.number().optional(),
  country: z.string().nullish(),
  listeners: z.number().optional(),
  plays: z.number().optional(),
})

export type Artist = z.infer<typeof artistSchema>
