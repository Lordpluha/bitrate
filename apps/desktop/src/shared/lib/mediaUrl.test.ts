import { describe, expect, it } from 'vitest'
import { mediaUrl } from './mediaUrl'

describe('mediaUrl', () => {
  it('maps a bare storage key into its folder through the proxy', () => {
    expect(mediaUrl('a b.webp', 'albums/covers')).toBe('/api-media/static/albums/covers/a%20b.webp')
  })

  it('proxies static paths, relative or on the API host', () => {
    expect(mediaUrl('/static/users/avatars/x.png', 'users/avatars')).toBe(
      '/api-media/static/users/avatars/x.png',
    )
    expect(
      mediaUrl('https://api.example.com/static/tracks/covers/t.webp?v=2', 'tracks/covers'),
    ).toBe('/api-media/static/tracks/covers/t.webp?v=2')
  })

  it('treats plain http on the API host like https', () => {
    expect(mediaUrl('http://localhost:3000/static/users/avatars/u.png', 'users/avatars')).toBe(
      '/api-media/static/users/avatars/u.png',
    )
  })

  it('treats a key that only contains a URL as a key', () => {
    expect(mediaUrl('mirror-https://cdn.example.com/a.webp', 'albums/covers')).toBe(
      `/api-media/static/albums/covers/${encodeURIComponent('mirror-https://cdn.example.com/a.webp')}`,
    )
  })

  it('keeps external images as they are', () => {
    expect(mediaUrl('https://lh3.googleusercontent.com/a/x', 'users/avatars')).toBe(
      'https://lh3.googleusercontent.com/a/x',
    )
  })

  it('has no image for empty, unknown root paths or broken URLs', () => {
    expect(mediaUrl(null, 'users/avatars')).toBeNull()
    expect(mediaUrl('  ', 'users/avatars')).toBeNull()
    expect(mediaUrl('/etc/passwd', 'users/avatars')).toBeNull()
    expect(mediaUrl('https://', 'users/avatars')).toBeNull()
  })
})
