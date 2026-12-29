import { describe, expect, it } from 'vitest'
import { getNcsArtistBioPrefix, parseNcsArtistBioLink } from './ncsArtistBio'

const PREFIX = 'Artist imported from NoCopyrightSounds:'
const bioFor = (path: string) => `${PREFIX} ${path}`

describe('getNcsArtistBioPrefix', () => {
  it('returns the NCS import bio prefix', () => {
    expect(getNcsArtistBioPrefix()).toBe(PREFIX)
  })
})

describe('parseNcsArtistBioLink', () => {
  it('builds an ncs.io link for a single-segment artist path', () => {
    expect(parseNcsArtistBioLink(bioFor('/artist/alan-walker'))).toEqual({
      href: 'https://ncs.io/artist/alan-walker',
      path: '/artist/alan-walker',
    })
  })

  it('accepts nested multi-character segments', () => {
    expect(parseNcsArtistBioLink(bioFor('/artist/123/alan_walker'))).toEqual({
      href: 'https://ncs.io/artist/123/alan_walker',
      path: '/artist/123/alan_walker',
    })
  })

  it('accepts more than one nested segment', () => {
    expect(parseNcsArtistBioLink(bioFor('/artist/a/b/c'))?.path).toBe(
      '/artist/a/b/c',
    )
  })

  it('ignores whitespace around the bio', () => {
    expect(
      parseNcsArtistBioLink(`  \n${bioFor('/artist/alan-walker')}\t `),
    ).toEqual({
      href: 'https://ncs.io/artist/alan-walker',
      path: '/artist/alan-walker',
    })
  })

  it('returns null when the bio lacks the NCS prefix', () => {
    const samePrefixLength = 'x'.repeat(PREFIX.length + 1)
    expect(
      parseNcsArtistBioLink(`${samePrefixLength}/artist/alan-walker`),
    ).toBeNull()
    expect(parseNcsArtistBioLink('A regular artist biography')).toBeNull()
  })

  it('returns null when the prefix only appears at the end', () => {
    expect(parseNcsArtistBioLink(`/artist/alan-walker ${PREFIX} `)).toBeNull()
  })

  it.each([
    ['a dot in the slug', '/artist/alan.walker'],
    ['a trailing slash', '/artist/alan-walker/'],
    ['a query string', '/artist/alan-walker?ref=x'],
    ['a fragment', '/artist/alan-walker#bio'],
    ['an empty slug', '/artist/'],
    ['a non-artist path', '/track/alan-walker'],
    ['an absolute foreign URL', 'https://evil.example/artist/alan-walker'],
    ['a protocol-relative URL', '//evil.example/artist/alan-walker'],
    ['an encoded character', '/artist/alan%20walker'],
  ])('returns null for a path with %s', (_label, path) => {
    expect(parseNcsArtistBioLink(bioFor(path))).toBeNull()
  })
})
