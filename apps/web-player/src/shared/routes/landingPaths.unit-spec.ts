import { expect, it } from 'vitest'
import { getPathLocale } from './landingPaths'

it.each([
  ['/pl', 'pl'],
  ['/uk', 'uk'],
  ['/', null],
  ['/main', null],
  ['/artist/pl', null],
  ['/playlists', null],
])('reads the language of %s as %s', (pathname, locale) => {
  expect(getPathLocale(pathname)).toBe(locale)
})
