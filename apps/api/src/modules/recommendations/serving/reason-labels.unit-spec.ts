import { beforeEach, describe, expect, it } from '@jest/globals'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { labelReasons } from './reason-labels'

describe('labelReasons', () => {
  beforeEach(() => {
    resetPrismaMock()
    prismaMock.track.findMany.mockResolvedValue([{ id: 't1', title: 'Night Drive' }] as never)
    prismaMock.artist.findMany.mockResolvedValue([{ id: 'a1', username: 'nova' }] as never)
    prismaMock.genre.findMany.mockResolvedValue([{ id: 'g1', name: 'Synthwave' }] as never)
  })

  it('names the track, artist or genre a reason points at', async () => {
    const labelled = await labelReasons(prismaMock, [
      { kind: 'SIMILAR_TO_TRACK', trackId: 't1' },
      { kind: 'FOLLOWED_ARTIST', artistId: 'a1' },
      { kind: 'PICKED_GENRE', genreId: 'g1' },
      { kind: 'POPULAR' },
    ])

    expect(labelled).toEqual([
      { kind: 'SIMILAR_TO_TRACK', trackId: 't1', label: 'Night Drive' },
      { kind: 'FOLLOWED_ARTIST', artistId: 'a1', label: 'nova' },
      { kind: 'PICKED_GENRE', genreId: 'g1', label: 'Synthwave' },
      { kind: 'POPULAR' },
    ])
  })

  it('asks each table once for the distinct ids it needs', async () => {
    await labelReasons(prismaMock, [
      { kind: 'SIMILAR_TO_TRACK', trackId: 't1' },
      { kind: 'SIMILAR_TO_TRACK', trackId: 't1' },
    ])

    expect(prismaMock.track.findMany).toHaveBeenCalledWith({
      where: { id: { in: ['t1'] } },
      select: { id: true, title: true },
    })
    expect(prismaMock.artist.findMany).not.toHaveBeenCalled()
    expect(prismaMock.genre.findMany).not.toHaveBeenCalled()
  })

  it('leaves a reason unlabelled when its target is gone', async () => {
    const [reason] = await labelReasons(prismaMock, [
      { kind: 'SIMILAR_TO_TRACK', trackId: 'deleted' },
    ])

    expect(reason).toEqual({ kind: 'SIMILAR_TO_TRACK', trackId: 'deleted' })
  })
})
