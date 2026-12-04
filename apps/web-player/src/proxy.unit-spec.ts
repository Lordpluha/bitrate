import { NextRequest } from 'next/server'
import { describe, expect, it } from 'vitest'
import { proxy } from './proxy'

/** A request for a protected player page carrying the given cookies. */
const protectedRequest = (cookies: Record<string, string>) => {
  const request = new NextRequest('https://bitrate.me/main')
  for (const [name, value] of Object.entries(cookies))
    request.cookies.set(name, value)
  return request
}

describe('proxy', () => {
  it.each([
    ['an access token', { user_access_token: 'at' }],
    ['only a refresh token', { user_refresh_token: 'rt' }],
  ])('lets a player session with %s through', (_label, cookies) => {
    expect(proxy(protectedRequest(cookies)).headers.get('location')).toBeNull()
  })

  /** Every session shares the cookie domain; an admin or artist sign-in is not a player one. */
  it.each([
    ['an admin', { staff_access_token: 'at', staff_refresh_token: 'rt' }],
    ['an artist', { artist_access_token: 'at' }],
    ['a pre-split', { access_token: 'at', refresh_token: 'rt' }],
  ])('sends a visitor with only %s session to login', (_label, cookies) => {
    const location = proxy(protectedRequest(cookies)).headers.get('location')

    expect(location).toBe('https://bitrate.me/auth/login')
  })
})

/** Where the guard sends a request for `path`; null lets it through. */
const redirectOf = (path: string, cookies: Record<string, string> = {}) => {
  const request = new NextRequest(`https://bitrate.me${path}`)
  for (const [name, value] of Object.entries(cookies))
    request.cookies.set(name, value)
  return proxy(request).headers.get('location')
}

describe('a visitor without a session', () => {
  it.each([
    '/',
    '/pl',
    '/uk',
    '/auth/login',
    '/auth/login/2fa',
    '/auth/registration',
    '/auth/forgot-password',
    '/auth/reset-password',
    '/verify-email',
    '/login',
    '/login/2fa',
    '/offline',
    '/legal/terms',
    '/legal/privacy',
    '/legal/community',
    '/legal/complaints',
    '/legal/copyright',
    '/artist/VLT',
    '/album/al1',
  ])('may open %s', (path) => {
    expect(redirectOf(path)).toBeNull()
  })

  it.each(['/legal/unknown', '/verify-email/other', '/mainly'])(
    'reaches the 404 of %s instead of login',
    (path) => {
      expect(redirectOf(path)).toBeNull()
    },
  )

  it.each(['/main', '/main/library', '/main/album', '/main/playlist/p1'])(
    'is sent from %s to login',
    (path) => {
      expect(redirectOf(path)).toBe('https://bitrate.me/auth/login')
    },
  )

  it.each([
    ['/main/album/al1', '/album/al1'],
    [
      '/main/artist/Luma%20Vale?utm_source=x',
      '/artist/Luma%20Vale?utm_source=x',
    ],
  ])('is sent from %s to its public page', (path, target) => {
    expect(redirectOf(path)).toBe(`https://bitrate.me${target}`)
  })
})

it('opens a public album in the player for a signed-in listener', () => {
  const session = { user_access_token: 'at' }

  expect(redirectOf('/album/al1', session)).toBe(
    'https://bitrate.me/main/album/al1',
  )
  expect(redirectOf('/main/album/al1', session)).toBeNull()
})
