import { describe, expect, it, vi } from 'vitest'

vi.mock('next/server', () => ({ connection: async () => undefined }))
vi.mock('@entities/Artist/api/server', () => ({
  listPublicArtists: async () => [
    { updatedAt: '2026-11-09T00:00:00.000Z', username: 'Luma Vale' },
  ],
}))
const { listPublicAlbums } = vi.hoisted(() => ({
  listPublicAlbums: vi.fn(async () => [
    { id: 'al1', updatedAt: '2026-11-10T00:00:00.000Z' },
  ]),
}))
vi.mock('@entities/Album/api/server', () => ({ listPublicAlbums }))

import { LEGAL_DOCUMENTS } from '@shared/legal'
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

  it('caps the albums it reads at the share of one sitemap file', async () => {
    await sitemap()

    expect(listPublicAlbums).toHaveBeenCalledWith({ maxItems: 24_000 })
  })

  it('links every landing language to the others, with English as the default', async () => {
    const entries = await sitemap()
    const landing = entries.find(({ url }) => new URL(url).pathname === '/pl')
    const languages = landing?.alternates?.languages ?? {}
    const paths = Object.fromEntries(
      Object.entries(languages).map(([lang, url]) => [
        lang,
        new URL(String(url)).pathname,
      ]),
    )

    expect(paths).toEqual({ en: '/', pl: '/pl', uk: '/uk', 'x-default': '/' })
  })

  it('leaves draft legal documents out', async () => {
    const paths = (await sitemap()).map(({ url }) => new URL(url).pathname)
    const listed = (slug: string) => paths.includes(`/legal/${slug}`)

    for (const { draft, slug } of LEGAL_DOCUMENTS) {
      expect(listed(slug)).toBe(!draft)
    }
  })

  it('lets crawlers reach the landing page and shared catalogue links', () => {
    const rules = robots().rules
    const rule = Array.isArray(rules) ? rules[0] : rules

    expect(rule?.allow).toEqual(['/', '/main/album/', '/main/artist/'])
  })
})
