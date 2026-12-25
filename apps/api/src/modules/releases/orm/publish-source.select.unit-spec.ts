import { describe, expect, it } from '@jest/globals'
import { PUBLISH_SOURCE_SELECT } from './publish-source.select'

describe('PUBLISH_SOURCE_SELECT', () => {
  it('reads the owner and the cover the catalogue tracks inherit', () => {
    expect(PUBLISH_SOURCE_SELECT.ownerArtistId).toBe(true)
    expect(PUBLISH_SOURCE_SELECT.cover).toBe(true)
  })

  it('reads only live track drafts in tracklist order with their audio and genres', () => {
    expect(PUBLISH_SOURCE_SELECT.trackDrafts).toEqual({
      where: { deletedAt: null },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        sourceTrackId: true,
        title: true,
        duration: true,
        isrc: true,
        audioKey: true,
        audioContentType: true,
        genres: { select: { genreId: true } },
      },
    })
  })

  it('reads contributor artists in a stable order', () => {
    expect(PUBLISH_SOURCE_SELECT.contributors).toEqual({
      orderBy: { id: 'asc' },
      select: { artistId: true },
    })
  })

  it('reads already linked tracks with their position and processing status', () => {
    expect(PUBLISH_SOURCE_SELECT.tracks).toEqual({
      select: { position: true, track: { select: { id: true, processingStatus: true } } },
    })
  })
})
