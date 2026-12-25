import { describe, expect, it } from '@jest/globals'
import { ALBUM_TRACKS_INCLUDE } from './album-tracks.include'

describe('ALBUM_TRACKS_INCLUDE', () => {
  it('loads only public tracks, hydrated, in disc then track order', () => {
    expect(ALBUM_TRACKS_INCLUDE).toEqual({
      tracks: {
        where: {
          track: { processingStatus: 'READY', deletedAt: null, publishedAt: { not: null } },
        },
        include: { track: true },
        orderBy: [{ discNumber: 'asc' }, { trackNumber: 'asc' }],
      },
    })
  })
})
