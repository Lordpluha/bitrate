import { describe, expect, it } from 'vitest'

import type { BuildSearchRowsInput } from './buildSearchRows'
import { buildSearchRows, getAllTabRows } from './buildSearchRows'

const input: BuildSearchRowsInput = {
  albums: [
    { id: 'album-1', title: 'Album One', cover: null, artistId: 'a1', rank: 1 },
  ],
  artists: [
    {
      id: 'artist-1',
      username: 'Artist One',
      avatar: null,
      bio: null,
      rank: 1,
    },
  ],
  playlists: [
    {
      id: 'playlist-1',
      title: 'Playlist One',
      cover: null,
      userId: 'u1',
      isPublic: true,
      rank: 1,
    },
  ],
  tracks: [
    {
      id: 'track-1',
      title: 'Track One',
      cover: null,
      artistId: 'a1',
      artistName: 'Artist One',
      rank: 1,
    },
  ],
  users: [
    {
      id: 'user-1',
      username: 'User One',
      avatar: null,
      description: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
}

describe('buildSearchRows', () => {
  it('groups every result type under its filter tab', () => {
    const groups = buildSearchRows(input)

    expect(Object.keys(groups).sort()).toEqual([
      'Albums',
      'Artists',
      'Playlists',
      'Profiles',
      'Songs',
    ])
  })

  it('links artists to their artist page and marks the avatar as circular', () => {
    const [artistRow] = buildSearchRows(input).Artists ?? []

    expect(artistRow).toMatchObject({
      circularImage: true,
      href: '/main/artist/Artist%20One',
      kind: 'Artist',
      title: 'Artist One',
    })
  })

  it('links profiles to their public page by username', () => {
    const [profileRow] = buildSearchRows(input).Profiles ?? []

    expect(profileRow?.href).toBe('/main/user/User%20One')
  })

  it('carries artistId on song rows so the subtitle can resolve a name', () => {
    const [songRow] = buildSearchRows(input).Songs ?? []

    expect(songRow?.artistId).toBe('a1')
  })

  it('lets song rows play the track they show', () => {
    const [songRow] = buildSearchRows(input).Songs ?? []

    expect(songRow).toMatchObject({
      id: input.tracks[0]?.id,
      playKind: 'track',
    })
  })

  it('gives every row its entity id so equal titles stay distinct', () => {
    const groups = buildSearchRows(input)

    expect(groups.Albums?.[0]?.id).toBe(input.albums[0]?.id)
    expect(groups.Profiles?.[0]?.id).toBe(input.users[0]?.id)
  })

  it('puts artists first on the All tab', () => {
    const rows = getAllTabRows(buildSearchRows(input))

    expect(rows[0]?.kind).toBe('Artist')
    expect(rows).toHaveLength(5)
  })

  it('skips empty groups on the All tab', () => {
    const rows = getAllTabRows(
      buildSearchRows({ ...input, artists: [], users: [] }),
    )

    expect(rows.map((row) => row.kind)).toEqual(['Song', 'Album', 'Playlist'])
  })
})

describe('song row subtitles', () => {
  it('shows the artist name when the track has one', () => {
    const [songRow] = buildSearchRows(input).Songs ?? []

    expect(songRow?.subtitle).toBe('Artist One')
  })

  it('falls back to a generic label without an artist name', () => {
    const tracks: BuildSearchRowsInput['tracks'] = [
      {
        artistId: 'a1',
        artistName: null,
        cover: null,
        id: 'track-2',
        rank: 1,
        title: 'Nameless',
      },
    ]
    const [songRow] = buildSearchRows({ ...input, tracks }).Songs ?? []

    expect(songRow?.subtitle).toBe('Song')
  })
})

describe('getAllTabRows limits', () => {
  it('shows at most four rows of each group', () => {
    const artists: BuildSearchRowsInput['artists'] = Array.from(
      { length: 6 },
      (_, index) => ({
        avatar: null,
        bio: null,
        id: `artist-${index}`,
        rank: 1,
        username: `Artist ${index}`,
      }),
    )
    const rows = getAllTabRows(buildSearchRows({ ...input, artists }))

    expect(rows.filter((row) => row.kind === 'Artist')).toHaveLength(4)
  })

  it('ignores groups that are missing altogether', () => {
    const [songRow] = buildSearchRows(input).Songs ?? []
    const rows = getAllTabRows(songRow ? { Songs: [songRow] } : {})

    expect(rows).toEqual([songRow])
  })
})
