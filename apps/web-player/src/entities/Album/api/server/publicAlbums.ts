import 'server-only'

import {
  albumResponseSchema,
  albumsPaginatedResponseSchema,
} from '@entities/Album/api/client/albumResponse.schema'
import {
  collectPages,
  publicServerClient,
  readPublic,
} from '@shared/api/server'

/** A takedown or a new release reaches the public pages within this many seconds. */
const REVALIDATE_S = 300
const PAGE_SIZE = 100

/** A published album by id; null when there is none. */
export const getPublicAlbum = async (id: string) => {
  const { data, response } = await publicServerClient.GET(
    '/api/v1/albums/{id}',
    /* the OpenAPI document leaves this route's `id` out, so the contract types reject it */
    { next: { revalidate: REVALIDATE_S }, params: { path: { id } } } as never,
  )
  return readPublic({ data, response, schema: albumResponseSchema })
}

type ListPublicAlbumsInput = { artistId?: string; maxItems: number }

/** Published albums, newest first: one artist's, or everybody's. */
export const listPublicAlbums = ({
  artistId,
  maxItems,
}: ListPublicAlbumsInput) =>
  collectPages({
    maxItems,
    readPage: async (page) => {
      const { data, response } = await publicServerClient.GET(
        '/api/v1/albums',
        {
          next: { revalidate: REVALIDATE_S },
          params: { query: { artistId, limit: PAGE_SIZE, page } },
        },
      )
      const schema = albumsPaginatedResponseSchema
      return readPublic({ data, response, schema }) ?? { data: [], total: 0 }
    },
  })
