import { beforeEach, describe, expect, it } from '@jest/globals'
import { AlbumType, ReleaseChangeStatus, ReleaseStatus, ReleaseUnpublishedBy } from '@prisma/client'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { ArtistMusicService } from './artist-music.service'
import type { MusicReleasesDto } from './dtos/music-catalogue.dto'
import { RELEASE_SUMMARY_SELECT } from './orm'

const ARTIST = 'artist-1'
const BASE_WHERE = { ownerArtistId: ARTIST, deletedAt: null }

type ReleaseRow = {
  id: string
  title: string
  status: ReleaseStatus
  isDemo: boolean
  unpublishedBy: ReleaseUnpublishedBy | null
  owner: { username: string }
  _count: { trackDrafts: number; tracks: number; changes: number }
}

const row = (over: Partial<ReleaseRow> = {}): ReleaseRow => ({
  id: 'rel-1',
  title: 'Live EP',
  status: ReleaseStatus.RELEASED,
  isDemo: false,
  unpublishedBy: null,
  owner: { username: 'nova' },
  _count: { trackDrafts: 2, tracks: 5, changes: 0 },
  ...over,
})

const input = (over: Partial<MusicReleasesDto> = {}): MusicReleasesDto => ({
  sort: 'updated',
  ...over,
})

describe('ArtistMusicService.counts', () => {
  beforeEach(() => resetPrismaMock())

  it('counts live original recordings and live releases of the artist', async () => {
    prismaMock.artistTrackDraft.count.mockResolvedValue(4)
    prismaMock.release.count.mockResolvedValue(2)

    await expect(new ArtistMusicService(prismaMock).counts(ARTIST)).resolves.toEqual({
      tracks: 4,
      releases: 2,
    })
    expect(prismaMock.artistTrackDraft.count).toHaveBeenCalledWith({
      where: { ...BASE_WHERE, sourceTrackId: null },
    })
    expect(prismaMock.release.count).toHaveBeenCalledWith({ where: BASE_WHERE })
  })
})

describe('ArtistMusicService.releases', () => {
  let service: ArtistMusicService

  const run = async (dto: MusicReleasesDto, rows: ReleaseRow[] = [], total = rows.length) => {
    prismaMock.release.findMany.mockResolvedValue(rows as never)
    prismaMock.release.count.mockResolvedValue(total)
    const result = await service.releases(ARTIST, dto)
    return { result, args: prismaMock.release.findMany.mock.calls[0]?.[0] }
  }

  beforeEach(() => {
    resetPrismaMock()
    service = new ArtistMusicService(prismaMock)
  })

  it('maps a live release with the larger of its draft and published track counts', async () => {
    const { result } = await run(
      input(),
      [row({ _count: { trackDrafts: 2, tracks: 5, changes: 1 } })],
      9,
    )

    expect(result).toEqual({
      data: [
        {
          id: 'rel-1',
          title: 'Live EP',
          status: ReleaseStatus.RELEASED,
          isDemo: false,
          acceptsChanges: true,
          hasPendingChanges: true,
          artistName: 'nova',
          trackCount: 5,
        },
      ],
      total: 9,
      page: 1,
      limit: 20,
    })
  })

  it('reports no pending changes and a draft-only count', async () => {
    const { result } = await run(input(), [
      row({ _count: { trackDrafts: 3, tracks: 0, changes: 0 } }),
    ])
    expect(result.data[0]).toMatchObject({ hasPendingChanges: false, trackCount: 3 })
  })

  it('accepts changes only when the artist took the release offline', async () => {
    const byArtist = row({
      status: ReleaseStatus.UNPUBLISHED,
      unpublishedBy: ReleaseUnpublishedBy.ARTIST,
    })
    const byStaff = row({
      status: ReleaseStatus.UNPUBLISHED,
      unpublishedBy: ReleaseUnpublishedBy.ADMIN,
    })
    const { result } = await run(input(), [byArtist, byStaff])
    expect(result.data.map((release) => release.acceptsChanges)).toEqual([true, false])
  })

  it('lists live releases newest first with the counts it maps', async () => {
    const { args } = await run(input())

    expect(args?.where).toStrictEqual(BASE_WHERE)
    expect(args).toMatchObject({
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      skip: 0,
      take: 20,
    })
    expect(args?.select).toEqual({
      ...RELEASE_SUMMARY_SELECT,
      cover: true,
      isDemo: true,
      unpublishedBy: true,
      owner: { select: { username: true } },
      _count: {
        select: {
          trackDrafts: { where: { deletedAt: null } },
          tracks: { where: { track: { deletedAt: null } } },
          changes: { where: { status: ReleaseChangeStatus.PENDING } },
        },
      },
    })
    expect(prismaMock.release.count).toHaveBeenCalledWith({ where: BASE_WHERE })
  })

  it('filters by title, status and type, counting with the same filter', async () => {
    const dto = input({ search: 'night', status: ReleaseStatus.DRAFT, type: AlbumType.EP })
    const { args } = await run(dto)
    const where = {
      ...BASE_WHERE,
      title: { contains: 'night', mode: 'insensitive' as const },
      status: ReleaseStatus.DRAFT,
      type: AlbumType.EP,
    }

    expect(args?.where).toEqual(where)
    expect(prismaMock.release.count).toHaveBeenCalledWith({ where })
  })

  it('sorts by title, or oldest first, with id as tie-breaker', async () => {
    const { args: byTitle } = await run(input({ sort: 'title' }))
    expect(byTitle?.orderBy).toEqual([{ title: 'asc' }, { id: 'asc' }])

    resetPrismaMock()
    const { args: oldest } = await run(input({ sort: 'oldest', page: 2, limit: 5 }))
    expect(oldest).toMatchObject({
      orderBy: [{ updatedAt: 'asc' }, { id: 'desc' }],
      skip: 5,
      take: 5,
    })
  })
})
