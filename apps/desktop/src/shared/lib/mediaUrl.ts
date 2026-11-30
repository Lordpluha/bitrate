/** Where the API keeps each kind of image, under its `/static` root. */
export type MediaFolder =
  | 'albums/covers'
  | 'artists/avatars'
  | 'artists/backgrounds'
  | 'playlists/covers'
  | 'tracks/covers'
  | 'users/avatars'

/** The renderer's own-origin prefix the dev and loopback proxies map onto the API root. */
const MEDIA_PROXY = '/api-media'

/**
 * A displayable URL for an image field from the API, or `null` when there is none.
 *
 * The API stores a bare key (`a1b2.webp`), a `/static/...` path or an absolute URL. Keys and
 * static paths go through the proxy, so they load from the renderer's origin under its CSP;
 * an absolute URL elsewhere (an OAuth avatar) is used as-is.
 */
export const mediaUrl = (value: string | null | undefined, folder: MediaFolder): string | null => {
  const source = value?.trim()
  if (!source) return null

  if (/^https?:\/\//.test(source)) {
    try {
      const url = new URL(source)
      return url.pathname.startsWith('/static/')
        ? `${MEDIA_PROXY}${url.pathname}${url.search}`
        : source
    } catch {
      return null
    }
  }
  if (source.startsWith('/static/')) return `${MEDIA_PROXY}${source}`
  if (source.startsWith('/')) return null
  return `${MEDIA_PROXY}/static/${folder}/${encodeURIComponent(source)}`
}
