import 'server-only'

import {
  artistResponseSchema,
  artistsPaginatedResponseSchema,
} from '@entities/Artist/api/client/artistResponse.schema'
import {
  collectPages,
  publicServerClient,
  readPublic,
} from '@shared/api/server'

/** A renamed or deleted artist leaves the public pages within this many seconds. */
const REVALIDATE_S = 300
const PAGE_SIZE = 100

/** An artist by username; null when there is none. */
export const getPublicArtist = async (username: string) => {
  const { data, response } = await publicServerClient.GET(
    '/api/v1/artists/username/{username}',
    { next: { revalidate: REVALIDATE_S }, params: { path: { username } } },
  )
  return readPublic({ data, response, schema: artistResponseSchema })
}

/** An artist by id; null when there is none. */
export const getPublicArtistById = async (id: string) => {
  const { data, response } = await publicServerClient.GET(
    '/api/v1/artists/{id}',
    { next: { revalidate: REVALIDATE_S }, params: { path: { id } } },
  )
  return readPublic({ data, response, schema: artistResponseSchema })
}

/** Every artist, up to `maxItems`. */
export const listPublicArtists = (maxItems: number) =>
  collectPages({
    maxItems,
    readPage: async (page) => {
      const { data, response } = await publicServerClient.GET(
        '/api/v1/artists',
        {
          next: { revalidate: REVALIDATE_S },
          params: { query: { limit: PAGE_SIZE, page } },
        },
      )
      const schema = artistsPaginatedResponseSchema
      return readPublic({ data, response, schema }) ?? { data: [], total: 0 }
    },
  })
