import { beforeEach, describe, expect, it } from '@jest/globals'
import type { AlbumsService } from '@modules/albums/albums.service'
import type { ReleaseTrackDeletionService } from '@modules/tracks/release-track-deletion.service'
import { ConflictException, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { prismaMock, resetPrismaMock, untypedSpy } from '@test/mocks'
import { mockDeep, mockReset } from 'jest-mock-extended'
import { RELEASE_ERRORS } from './errors'
import type { ReleaseChangesService } from './release-changes.service'
import { ReleaseDeletionService } from './release-deletion.service'

const OWNER = '019a0000-0000-7000-8000-000000000001'
const ID = '019a0000-0000-7000-8000-000000000002'
const TRACK = '019a0000-0000-7000-8000-000000000003'
const ALBUM = '019a0000-0000-7000-8000-000000000004'
const VERSION = { expectedUpdatedAt: '2026-11-09T10:00:00.000Z' }

type StoredRelease = { albumId: string | null; tracks: { trackId: string }[] }

describe('release deletion outcomes', () => {
  const tx = mockDeep<Prisma.TransactionClient>()
  const tracks = mockDeep<ReleaseTrackDeletionService>()
  const albums = mockDeep<AlbumsService>()
  const changes = mockDeep<ReleaseChangesService>()
  let service: ReleaseDeletionService

  const storeRelease = (release: StoredRelease) => {
    tx.release.findUniqueOrThrow.mockResolvedValue(release as never)
  }

  beforeEach(() => {
    resetPrismaMock()
    mockReset(tx)
    mockReset(tracks)
    mockReset(albums)
    mockReset(changes)
    prismaMock.$transaction.mockImplementation(async (callback) => {
      if (typeof callback !== 'function') throw new Error('Expected transaction')
      return await callback(tx)
    })
    tx.release.updateMany.mockResolvedValue({ count: 1 })
    tx.artistTrackDraft.count.mockResolvedValue(0)
    storeRelease({ albumId: null, tracks: [{ trackId: TRACK }] })
    service = new ReleaseDeletionService(prismaMock, tracks, albums, changes)
  })

  it('claims only the expected live version of the owned release and clears its UPC', async () => {
    await service.remove(OWNER, ID, VERSION)

    expect(tx.release.updateMany).toHaveBeenCalledWith({
      where: {
        id: ID,
        ownerArtistId: OWNER,
        deletedAt: null,
        updatedAt: new Date(VERSION.expectedUpdatedAt),
      },
      data: { deletedAt: expect.any(Date), upc: null },
    })
  })

  it('reads the album and recordings of the claimed release', async () => {
    await service.remove(OWNER, ID, VERSION)

    expect(tx.release.findUniqueOrThrow).toHaveBeenCalledWith({
      where: { id: ID },
      select: { albumId: true, tracks: { select: { trackId: true } } },
    })
  })

  it('soft-deletes the owned drafts of the release and frees their ISRCs', async () => {
    await service.remove(OWNER, ID, VERSION)

    expect(tx.artistTrackDraft.updateMany).toHaveBeenCalledWith({
      where: { releaseId: ID, ownerArtistId: OWNER, deletedAt: null },
      data: { deletedAt: expect.any(Date), isrc: null },
    })
  })

  it('reports a missing release as not found without touching anything else', async () => {
    tx.release.updateMany.mockResolvedValue({ count: 0 })
    tx.release.findFirst.mockResolvedValue(null)

    await expect(service.remove(OWNER, ID, VERSION)).rejects.toEqual(
      new NotFoundException(RELEASE_ERRORS.NOT_FOUND),
    )
    expect(tx.release.findFirst).toHaveBeenCalledWith({
      where: { id: ID, ownerArtistId: OWNER, deletedAt: null },
      select: { id: true },
    })
    expect(tx.release.findUniqueOrThrow).not.toHaveBeenCalled()
    expect(changes.discardCovers).not.toHaveBeenCalled()
  })

  it('reports a stale version of a visible release as a conflict', async () => {
    tx.release.updateMany.mockResolvedValue({ count: 0 })
    tx.release.findFirst.mockResolvedValue({ id: ID } as never)

    await expect(service.remove(OWNER, ID, VERSION)).rejects.toEqual(
      new ConflictException(RELEASE_ERRORS.CHANGED),
    )
    expect(tx.release.findUniqueOrThrow).not.toHaveBeenCalled()
    expect(tracks.remove).not.toHaveBeenCalled()
  })

  it('skips recording cleanup when the release has no tracks', async () => {
    storeRelease({ albumId: null, tracks: [] })

    await service.remove(OWNER, ID, VERSION)

    expect(tx.artistTrackDraft.count).not.toHaveBeenCalled()
    expect(tracks.remove).not.toHaveBeenCalled()
  })

  it('deletes the release album when one exists', async () => {
    storeRelease({ albumId: ALBUM, tracks: [{ trackId: TRACK }] })

    await service.remove(OWNER, ID, VERSION)

    expect(untypedSpy(albums.deleteReleaseAlbum)).toHaveBeenCalledWith(tx, ALBUM, expect.any(Date))
  })

  it('leaves albums alone when the release has none', async () => {
    await service.remove(OWNER, ID, VERSION)

    expect(albums.deleteReleaseAlbum).not.toHaveBeenCalled()
  })

  it('invalidates track and catalogue caches after commit', async () => {
    await service.remove(OWNER, ID, VERSION)

    expect(tracks.invalidateCaches).toHaveBeenCalledTimes(1)
    expect(albums.invalidateCatalogueCaches).toHaveBeenCalledTimes(1)
  })
})
