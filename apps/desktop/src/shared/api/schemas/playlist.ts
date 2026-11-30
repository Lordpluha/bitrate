import { z } from 'zod'
import { trackSchema } from './catalog'
import { mediaField } from './common'

/** Who owns a playlist; the avatar is missing on some endpoints. */
export const playlistOwnerSchema = z.object({
  id: z.string(),
  username: z.string(),
  avatar: mediaField,
})

export const playlistSchema = z.object({
  id: z.string(),
  title: z.string(),
  cover: mediaField,
  description: z.string().nullish(),
  isPublic: z.boolean().optional(),
  followersCount: z.number().optional(),
  userId: z.string(),
  updatedAt: z.string().optional(),
  user: playlistOwnerSchema.optional(),
  _count: z.object({ tracks: z.number() }).optional(),
  /** `/playlists/me` previews: the first four tracks, for the cover mosaic. */
  tracks: z.array(z.object({ id: z.string(), cover: mediaField })).optional(),
})

export type Playlist = z.infer<typeof playlistSchema>

/** A playlist with its full track list (`GET /playlists/{id}`). */
export const playlistDetailSchema = playlistSchema.extend({
  tracks: z.array(trackSchema.extend({ playlistTrackId: z.string().optional() })),
})

export type PlaylistDetail = z.infer<typeof playlistDetailSchema>
