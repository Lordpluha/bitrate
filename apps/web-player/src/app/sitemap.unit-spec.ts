import { describe, expect, it, vi } from 'vitest'

vi.mock('next/server', () => ({ connection: async () => undefined }))
vi.mock('@entities/Artist/api/server', () => ({
  listPublicArtists: async () => [
    { updatedAt: '2026-11-09T00:00:00.000Z', username: 'Luma Vale' },
  ],
}))
vi.mock('@entities/Album/api/server', () => ({
  listPublicAlbums: async () => [
    { id: 'al1', updatedAt: '2026-11-10T00:00:00.000Z' },
  ],
}))

import robots from './robots'
import sitemap from './sitemap'

describe('public crawler metadata', () => {
  it('lists the landing page, the legal documents and the catalogue', async () => {
    const entries = await sitemap()
    const paths = entries.map(({ url }) => new URL(url).pathname)

    expect(paths).toEqual(
      expect.arrayContaining([
        '/',
        '/pl',
        '/uk',
        '/legal/terms',
        '/artist/Luma%20Vale',
        '/album/al1',
      ]),
    )
    expect(entries.at(-1)?.lastModified).toBe('2026-11-10T00:00:00.000Z')
  })

  it('does not advertise routes that robots disallow', async () => {
    const urls = (await sitemap()).map(({ url }) => new URL(url).pathname)
    const rules = robots().rules
    const toPaths = (value: string | string[] | undefined) =>
      value === undefined ? [] : Array.isArray(value) ? value : [value]
    const disallowed = Array.isArray(rules)
      ? rules.flatMap((rule) => toPaths(rule.disallow))
      : toPaths(rules?.disallow)

    expect(disallowed).not.toEqual([])
    expect(
      urls.some((url) =>
        disallowed.some((path) => url === path || url.startsWith(path)),
      ),
    ).toBe(false)
  })
})
