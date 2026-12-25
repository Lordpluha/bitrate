import { describe, expect, it } from 'vitest'
import { config } from './proxy'

/** Whether Next.js runs the guard for `path`, reading the matchers as anchored patterns. */
const isGuarded = (path: string) =>
  config.matcher.some((matcher) => new RegExp(`^${matcher}$`).test(path))

describe('proxy matcher', () => {
  it.each(['/', '/main', '/main/library', '/artist/VLT', '/auth/login'])(
    'runs the guard for the page %s',
    (path) => {
      expect(isGuarded(path)).toBe(true)
    },
  )

  it.each([
    '/api/v1/me',
    '/monitoring',
    '/_next/static/chunks/app.js',
    '/_next/image',
    '/favicon.ico',
    '/manifest.webmanifest',
    '/robots.txt',
    '/sitemap.xml',
    '/icons/logo.svg',
    '/covers/album.webp',
  ])('lets %s bypass the guard', (path) => {
    expect(isGuarded(path)).toBe(false)
  })
})
