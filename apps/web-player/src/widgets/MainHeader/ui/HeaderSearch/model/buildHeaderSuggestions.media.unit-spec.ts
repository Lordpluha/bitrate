import { describe, expect, it } from 'vitest'
import { getAlbumCoverUrl, getPlaylistCoverUrl } from '@/shared/utils/mediaUrl'
import { buildHeaderSuggestions } from './buildHeaderSuggestions'

const labels = {
  album: 'Album',
  genre: 'Genre',
  playlist: 'Playlist',
  search: 'Search',
  song: 'Song',
  unknown: 'Unknown',
}
const track = (i: number) => ({
  artistId: 'a1',
  artistName: 'A',
  cover: null,
  id: `t${i}`,
  rank: 1,
  title: `Track ${i}`,
})
const playlist = (i: number) => ({
  cover: `p${i}.jpg`,
  id: `p${i}`,
  isPublic: true,
  rank: 1,
  title: `Playlist ${i}`,
  userId: 'u',
})
const album = (i: number) => ({
  artistId: 'a1',
  cover: `al${i}.jpg`,
  id: `al${i}`,
  rank: 1,
  title: `Album ${i}`,
})

type Results = {
  albums?: ReturnType<typeof album>[]
  playlists?: ReturnType<typeof playlist>[]
  tracks?: ReturnType<typeof track>[]
}

const media = ({ albums = [], playlists = [], tracks = [] }: Results) =>
  buildHeaderSuggestions({
    categories: [],
    history: [],
    labels,
    query: 'night',
    results: { albums, playlists, tracks },
  }).slice(1)

describe('buildHeaderSuggestions media results', () => {
  it('shows at most three songs', () => {
    expect(
      media({ tracks: [0, 1, 2, 3].map(track) }).map(({ title }) => title),
    ).toEqual(['Track 0', 'Track 1', 'Track 2'])
  })

  it('shows at most three playlists linking to their pages', () => {
    expect(media({ playlists: [0, 1, 2, 3].map(playlist) })).toEqual(
      [0, 1, 2].map((i) => ({
        href: `/main/playlist/p${i}`,
        image: getPlaylistCoverUrl(`p${i}.jpg`),
        subtitle: 'Playlist',
        title: `Playlist ${i}`,
        type: 'media',
      })),
    )
  })

  it('shows at most two albums linking to their pages', () => {
    expect(media({ albums: [0, 1, 2].map(album) })).toEqual(
      [0, 1].map((i) => ({
        href: `/main/album/al${i}`,
        image: getAlbumCoverUrl(`al${i}.jpg`),
        subtitle: 'Album',
        title: `Album ${i}`,
        type: 'media',
      })),
    )
  })

  it('lists songs, then playlists, then albums', () => {
    expect(
      media({
        albums: [album(0)],
        playlists: [playlist(0)],
        tracks: [track(0)],
      }).map(({ title }) => title),
    ).toEqual(['Track 0', 'Playlist 0', 'Album 0'])
  })
})
