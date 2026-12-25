import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { buildAdminArtist, buildArtist } from './__tests__/fixtures/admin-artists.fixtures'
import { AdminArtistsService } from './admin-artists.service'
import { EXISTENCE_SELECT } from './orm'

/** Query scoping of the operator artist directory's read paths. */
describe('AdminArtistsService queries', () => {
  let service: AdminArtistsService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new AdminArtistsService(prisma)
  })

  it('findAll counts with the same filters it lists with', async () => {
    prisma.artist.findMany.mockResolvedValue([] as never)
    prisma.artist.count.mockResolvedValue(0)

    await service.findAll({ verified: true, q: 'dj' })

    const listWhere = prisma.artist.findMany.mock.calls[0]?.[0]?.where
    expect(listWhere).toMatchObject({ verified: true })
    expect(prisma.artist.count).toHaveBeenCalledWith({ where: listWhere })
  })

  it('findById counts only live content, unexpired sessions and open reports of the artist', async () => {
    prisma.artist.findFirst.mockResolvedValue(buildAdminArtist() as never)
    prisma.track.count.mockResolvedValue(0)
    prisma.album.count.mockResolvedValue(0)
    prisma.artistSession.count.mockResolvedValue(0)
    prisma.moderationReport.count.mockResolvedValue(0)

    await service.findById('artist-1')

    expect(prisma.track.count).toHaveBeenCalledWith({
      where: { artistId: 'artist-1', deletedAt: null },
    })
    expect(prisma.album.count).toHaveBeenCalledWith({
      where: { artistId: 'artist-1', deletedAt: null },
    })
    expect(prisma.artistSession.count).toHaveBeenCalledWith({
      where: { artistId: 'artist-1', expiresAt: { gt: expect.any(Date) } },
    })
    expect(prisma.moderationReport.count).toHaveBeenCalledWith({
      where: { entityType: 'artist', entityId: 'artist-1', status: 'OPEN' },
    })
  })

  it('updateVerification checks existence of the requested artist only', async () => {
    prisma.artist.findFirst.mockResolvedValue(null)

    await expect(service.updateVerification('artist-7', { verified: true })).rejects.toThrow()

    expect(prisma.artist.findFirst).toHaveBeenCalledWith({
      where: { id: 'artist-7' },
      select: EXISTENCE_SELECT,
    })
  })

  describe('findTracks', () => {
    it('checks the artist, selects the track summary and counts the same filter', async () => {
      prisma.artist.findFirst.mockResolvedValue(buildArtist() as never)
      prisma.track.findMany.mockResolvedValue([] as never)
      prisma.track.count.mockResolvedValue(0)

      await service.findTracks('artist-1', { status: 'deactivated' })

      expect(prisma.artist.findFirst).toHaveBeenCalledWith({
        where: { id: 'artist-1' },
        select: { id: true },
      })
      expect(prisma.track.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          select: {
            id: true,
            title: true,
            cover: true,
            processingStatus: true,
            playCount: true,
            deletedAt: true,
            createdAt: true,
          },
        }),
      )
      expect(prisma.track.count).toHaveBeenCalledWith({
        where: { artistId: 'artist-1', deletedAt: { not: null } },
      })
    })
  })

  describe('findAlbums', () => {
    it('checks the artist, selects the album summary and counts the same filter', async () => {
      prisma.artist.findFirst.mockResolvedValue(buildArtist() as never)
      prisma.album.findMany.mockResolvedValue([] as never)
      prisma.album.count.mockResolvedValue(0)

      await service.findAlbums('artist-1', { status: 'deactivated' })

      expect(prisma.artist.findFirst).toHaveBeenCalledWith({
        where: { id: 'artist-1' },
        select: { id: true },
      })
      expect(prisma.album.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          select: {
            id: true,
            title: true,
            cover: true,
            type: true,
            totalTracks: true,
            releaseDate: true,
            deletedAt: true,
            createdAt: true,
          },
        }),
      )
      expect(prisma.album.count).toHaveBeenCalledWith({
        where: { artistId: 'artist-1', deletedAt: { not: null } },
      })
    })
  })
})
