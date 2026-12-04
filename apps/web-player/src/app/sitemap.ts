import { listPublicAlbums } from '@entities/Album/api/server'
import { listPublicArtists } from '@entities/Artist/api/server'
import { LEGAL_DOCUMENTS } from '@shared/legal'
import { LANDING_PATHS, ROUTES } from '@shared/routes'
import { toAbsoluteUrl } from '@shared/seo'
import type { MetadataRoute } from 'next'
import { connection } from 'next/server'

/** One sitemap file holds at most 50,000 URLs; artists and albums share that. */
const MAX_PER_KIND = 24_000

/**
 * Every page a search engine should index. Built per request from cached API reads, because the
 * image is built without an API to ask. If the API fails, so does the sitemap: a crawler keeps
 * the last good copy instead of reading a catalogue that looks empty.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection()
  const [artists, albums] = await Promise.all([
    listPublicArtists(MAX_PER_KIND),
    listPublicAlbums({ maxItems: MAX_PER_KIND }),
  ])

  const landingLanguages = {
    en: toAbsoluteUrl(LANDING_PATHS.en),
    pl: toAbsoluteUrl(LANDING_PATHS.pl),
    uk: toAbsoluteUrl(LANDING_PATHS.uk),
    'x-default': toAbsoluteUrl(LANDING_PATHS.en),
  }

  return [
    ...Object.values(LANDING_PATHS).map((path) => ({
      alternates: { languages: landingLanguages },
      url: toAbsoluteUrl(path),
    })),
    ...LEGAL_DOCUMENTS.filter(({ draft }) => !draft).map(({ slug }) => ({
      url: toAbsoluteUrl(ROUTES.legal(slug)),
    })),
    ...artists.map(({ updatedAt, username }) => ({
      lastModified: updatedAt,
      url: toAbsoluteUrl(ROUTES.publicArtist(username)),
    })),
    ...albums.map(({ id, updatedAt }) => ({
      lastModified: updatedAt,
      url: toAbsoluteUrl(ROUTES.publicAlbum(id)),
    })),
  ]
}
