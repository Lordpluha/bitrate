import { z } from 'zod'

/** An image field: a storage key, a `/static` path, a URL, or nothing. */
export const mediaField = z.string().nullish()

/** The API's page wrapper around a list. */
export const pageOf = <TItem extends z.ZodType>(item: TItem) =>
  z.object({
    data: z.array(item),
    total: z.number(),
    page: z.number(),
    limit: z.number(),
  })

export type Page<TItem> = {
  data: TItem[]
  total: number
  page: number
  limit: number
}

/** An artist as embedded in tracks, albums and history: enough to name and link it. */
export const artistRefSchema = z.object({
  id: z.string(),
  username: z.string(),
  avatar: mediaField,
})

export type ArtistRef = z.infer<typeof artistRefSchema>

/** A listener as other listeners see them. */
export const publicUserSchema = z.object({
  id: z.string(),
  username: z.string(),
  avatar: mediaField,
  description: z.string().nullish(),
})

export type PublicUser = z.infer<typeof publicUserSchema>
