import {
  fallbackArtistImage,
  fallbackPlaylistCover,
  fallbackUserAvatar,
} from '@shared/constants'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getAlbumCoverUrl,
  getApiUrl,
  getArtistAvatarUrl,
  getArtistBackgroundUrl,
  getMediaFallbackUrl,
  getPlaylistCoverUrl,
  getTrackCoverUrl,
  getUserAvatarUrl,
} from './mediaUrl'

const API = 'https://api.test'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('getApiUrl', () => {
  it('joins the API base without its trailing slash and the path', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', `${API}/`)
    expect(getApiUrl('/tracks')).toBe(`${API}/tracks`)
  })

  it('adds a leading slash only when the path lacks one', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', API)
    expect(getApiUrl('tracks/')).toBe(`${API}/tracks/`)
    expect(getApiUrl('/tracks/1')).toBe(`${API}/tracks/1`)
  })

  it('returns a relative path when the API base is not configured', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', undefined)
    expect(getApiUrl('/tracks')).toBe('/tracks')
  })
})

describe('getMediaFallbackUrl', () => {
  it('returns the placeholder of each media kind', () => {
    expect(getMediaFallbackUrl('user')).toBe(fallbackUserAvatar)
    expect(getMediaFallbackUrl('artist')).toBe(fallbackArtistImage)
  })
})

describe('getUserAvatarUrl', () => {
  it('falls back for missing or blank values', () => {
    expect(getUserAvatarUrl(null)).toBe(fallbackUserAvatar)
    expect(getUserAvatarUrl(undefined)).toBe(fallbackUserAvatar)
    expect(getUserAvatarUrl('   ')).toBe(fallbackUserAvatar)
  })

  it('proxies a trimmed, encoded file name from the users folder', () => {
    expect(getUserAvatarUrl('  a b.png  ')).toBe(
      '/api-media/static/users/avatars/a%20b.png',
    )
  })

  it('keeps local /images/ paths as they are', () => {
    expect(getUserAvatarUrl('/images/me.png')).toBe('/images/me.png')
  })

  it('proxies a relative /static/ path', () => {
    expect(getUserAvatarUrl('/static/users/avatars/a.png')).toBe(
      '/api-media/static/users/avatars/a.png',
    )
  })

  it('falls back for any other absolute path', () => {
    expect(getUserAvatarUrl('/other/a.png')).toBe(fallbackUserAvatar)
    expect(getUserAvatarUrl('/other/images/')).toBe(fallbackUserAvatar)
    expect(getUserAvatarUrl('/other/static/')).toBe(fallbackUserAvatar)
  })

  it('proxies a bare file name that ends with a slash', () => {
    expect(getUserAvatarUrl('folder/')).toBe(
      '/api-media/static/users/avatars/folder%2F',
    )
  })
})

describe('getUserAvatarUrl with absolute URLs', () => {
  it('returns http and https URLs from other origins unchanged', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', API)
    expect(getUserAvatarUrl('http://cdn.test/a.png')).toBe(
      'http://cdn.test/a.png',
    )
    expect(getUserAvatarUrl('https://cdn.test/static/a.png')).toBe(
      'https://cdn.test/static/a.png',
    )
  })

  it('returns absolute URLs unchanged when the API base is not set', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', undefined)
    expect(getUserAvatarUrl('https://cdn.test/a.png')).toBe(
      'https://cdn.test/a.png',
    )
  })

  it('proxies static media served by the API origin, keeping the query', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', `${API}/`)
    expect(getUserAvatarUrl(`${API}/static/users/avatars/a.png?v=2`)).toBe(
      '/api-media/static/users/avatars/a.png?v=2',
    )
  })

  it('does not proxy non-static paths of the API origin', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', API)
    expect(getUserAvatarUrl(`${API}/files/a.png`)).toBe(`${API}/files/a.png`)
    expect(getUserAvatarUrl(`${API}/files/static/`)).toBe(
      `${API}/files/static/`,
    )
  })

  it('falls back for a malformed absolute URL', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', API)
    expect(getUserAvatarUrl('https://')).toBe(fallbackUserAvatar)
  })

  it('treats a URL-like suffix in a file name as a file name', () => {
    expect(getUserAvatarUrl('ahttp://')).toBe(
      '/api-media/static/users/avatars/ahttp%3A%2F%2F',
    )
    expect(getUserAvatarUrl('ahttps://')).toBe(
      '/api-media/static/users/avatars/ahttps%3A%2F%2F',
    )
  })
})

describe('media helpers per kind', () => {
  it('uses the folder and placeholder of each kind', () => {
    expect(getPlaylistCoverUrl('a.png')).toBe(
      '/api-media/static/playlists/covers/a.png',
    )
    expect(getPlaylistCoverUrl(null)).toBe(fallbackPlaylistCover)
    expect(getTrackCoverUrl('a.png')).toBe(
      '/api-media/static/tracks/covers/a.png',
    )
    expect(getTrackCoverUrl(null)).toBe(getMediaFallbackUrl('track'))
    expect(getAlbumCoverUrl('a.png')).toBe(
      '/api-media/static/albums/covers/a.png',
    )
    expect(getAlbumCoverUrl(null)).toBe(getMediaFallbackUrl('album'))
    expect(getArtistAvatarUrl('a.png')).toBe(
      '/api-media/static/artists/avatars/a.png',
    )
    expect(getArtistAvatarUrl(null)).toBe(fallbackArtistImage)
  })

  it('falls back from an artist background to the artist avatar', () => {
    expect(getArtistBackgroundUrl('bg.png', 'a.png')).toBe(
      '/api-media/static/artists/backgrounds/bg.png',
    )
    expect(getArtistBackgroundUrl(null, 'a.png')).toBe(
      '/api-media/static/artists/avatars/a.png',
    )
    expect(getArtistBackgroundUrl(null, null)).toBe(fallbackArtistImage)
  })
})
