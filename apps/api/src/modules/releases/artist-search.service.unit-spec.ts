import { beforeEach, describe, expect, it } from '@jest/globals'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { ArtistSearchService } from './artist-search.service'

const newestFirst = [{ updatedAt: 'desc' as const }, { id: 'desc' as const }]
const titleMatch = { contains: 'night', mode: 'insensitive' as const }

describe('ArtistSearchService.search', () => {
  let service: ArtistSearchService

  beforeEach(() => {
    resetPrismaMock()
    service = new ArtistSearchService(prismaMock)
  })

  it('groups the matching releases, track drafts and tasks', async () => {
    const releases = [{ id: 'r1', title: 'Night Drive', type: 'SINGLE', status: 'DRAFT' }]
    const tracks = [{ id: 't1', title: 'Nightfall', status: 'DRAFT', releaseId: null }]
    const tasks = [
      {
        id: 'k1',
        title: 'Night cover',
        status: 'OPEN',
        release: { id: 'r1', title: 'Night Drive' },
      },
    ]
    prismaMock.release.findMany.mockResolvedValue(releases as never)
    prismaMock.artistTrackDraft.findMany.mockResolvedValue(tracks as never)
    prismaMock.releaseTask.findMany.mockResolvedValue(tasks as never)

    await expect(service.search('artist-1', 'night')).resolves.toEqual({ releases, tracks, tasks })
  })

  it('searches only the artist’s live releases, newest first, five at most', async () => {
    prismaMock.release.findMany.mockResolvedValue([])
    prismaMock.artistTrackDraft.findMany.mockResolvedValue([])
    prismaMock.releaseTask.findMany.mockResolvedValue([])

    await service.search('artist-1', 'night')

    expect(prismaMock.release.findMany).toHaveBeenCalledWith({
      where: { ownerArtistId: 'artist-1', deletedAt: null, title: titleMatch },
      orderBy: newestFirst,
      take: 5,
      select: { id: true, title: true, type: true, status: true },
    })
  })

  it('searches only the artist’s live track drafts, newest first, five at most', async () => {
    prismaMock.release.findMany.mockResolvedValue([])
    prismaMock.artistTrackDraft.findMany.mockResolvedValue([])
    prismaMock.releaseTask.findMany.mockResolvedValue([])

    await service.search('artist-1', 'night')

    expect(prismaMock.artistTrackDraft.findMany).toHaveBeenCalledWith({
      where: { ownerArtistId: 'artist-1', deletedAt: null, title: titleMatch },
      orderBy: newestFirst,
      take: 5,
      select: { id: true, title: true, status: true, releaseId: true },
    })
  })

  it('searches tasks of the artist’s live releases with their release, five at most', async () => {
    prismaMock.release.findMany.mockResolvedValue([])
    prismaMock.artistTrackDraft.findMany.mockResolvedValue([])
    prismaMock.releaseTask.findMany.mockResolvedValue([])

    await service.search('artist-1', 'night')

    expect(prismaMock.releaseTask.findMany).toHaveBeenCalledWith({
      where: { release: { ownerArtistId: 'artist-1', deletedAt: null }, title: titleMatch },
      orderBy: newestFirst,
      take: 5,
      select: {
        id: true,
        title: true,
        status: true,
        release: { select: { id: true, title: true } },
      },
    })
  })
})
