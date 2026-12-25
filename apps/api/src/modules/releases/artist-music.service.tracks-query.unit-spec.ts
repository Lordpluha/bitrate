import { beforeEach, describe, expect, it } from '@jest/globals'
import { ArtistTrackStatus, ArtistTrackVersion } from '@prisma/client'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { ArtistMusicService } from './artist-music.service'
import type { MusicTracksDto } from './dtos/music-catalogue.dto'

const ARTIST = 'artist-1'
const BASE_WHERE = { ownerArtistId: ARTIST, sourceTrackId: null, deletedAt: null }

const input = (over: Partial<MusicTracksDto> = {}): MusicTracksDto => ({ sort: 'updated', ...over })

describe('ArtistMusicService.tracks query', () => {
  let service: ArtistMusicService

  const run = async (dto: MusicTracksDto) => {
    await service.tracks(ARTIST, dto)
    const args = prismaMock.artistTrackDraft.findMany.mock.calls[0]?.[0]
    const count = prismaMock.artistTrackDraft.count.mock.calls[0]?.[0]
    return { args, count }
  }

  beforeEach(() => {
    resetPrismaMock()
    service = new ArtistMusicService(prismaMock)
    prismaMock.artistTrackDraft.findMany.mockResolvedValue([])
    prismaMock.artistTrackDraft.count.mockResolvedValue(0)
  })

  it('lists the artist own live originals, newest first, on the first page', async () => {
    const { args, count } = await run(input())

    expect(args).toMatchObject({
      where: BASE_WHERE,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      skip: 0,
      take: 20,
    })
    expect(args?.where).toStrictEqual(BASE_WHERE)
    expect(count).toEqual({ where: BASE_WHERE })
  })

  it('filters by title, status and type, counting with the same filter', async () => {
    const { args, count } = await run(
      input({ search: 'night', status: ArtistTrackStatus.READY, type: ArtistTrackVersion.LIVE }),
    )
    const where = {
      ...BASE_WHERE,
      title: { contains: 'night', mode: 'insensitive' },
      status: ArtistTrackStatus.READY,
      version: ArtistTrackVersion.LIVE,
    }

    expect(args?.where).toEqual(where)
    expect(count).toEqual({ where })
  })

  it('sorts by title with id as tie-breaker', async () => {
    const { args } = await run(input({ sort: 'title' }))
    expect(args?.orderBy).toEqual([{ title: 'asc' }, { id: 'asc' }])
  })

  it('sorts oldest first with id as tie-breaker', async () => {
    const { args } = await run(input({ sort: 'oldest' }))
    expect(args?.orderBy).toEqual([{ updatedAt: 'asc' }, { id: 'desc' }])
  })

  it('pages with the requested limit', async () => {
    const { args } = await run(input({ page: 3, limit: 10 }))
    expect(args).toMatchObject({ skip: 20, take: 10 })
  })
})
