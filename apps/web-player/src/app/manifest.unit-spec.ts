import { describe, expect, it } from 'vitest'

import manifest from './manifest'

describe('web app manifest', () => {
  it('installs as a standalone app that opens the player', () => {
    expect(manifest()).toMatchObject({
      display: 'standalone',
      scope: '/',
      start_url: '/main',
    })
  })

  it('is listed under music in app stores', () => {
    expect(manifest().categories).toEqual(['music', 'entertainment'])
  })

  it('offers both install icon sizes and a maskable icon', () => {
    expect(manifest().icons).toEqual([
      {
        purpose: 'any',
        sizes: '192x192',
        src: '/icon-192.png',
        type: 'image/png',
      },
      {
        purpose: 'any',
        sizes: '512x512',
        src: '/icon-512.png',
        type: 'image/png',
      },
      {
        purpose: 'maskable',
        sizes: '512x512',
        src: '/icon-512.png',
        type: 'image/png',
      },
    ])
  })

  it('offers shortcuts to search, the library and liked songs', () => {
    expect(manifest().shortcuts).toEqual([
      { name: 'Search', url: '/main/search' },
      { name: 'Your Library', url: '/main/library' },
      { name: 'Liked Songs', url: '/main/liked-songs' },
    ])
  })
})
