import { beforeEach, describe, expect, it } from '@jest/globals'
import { ReleaseChangeStatus, ReleaseStatus, ReleaseUnpublishedBy } from '@prisma/client'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { ArtistMusicService } from './artist-music.service'
import type { MusicTracksDto } from './dtos/music-catalogue.dto'

const ARTIST = 'artist-1'

type TrackRow = {
  id: string
  title: string
  cover: string | null
  owner: { username: string }
  release: {
    id: string
    title: string
    cover: string | null
    deletedAt: Date | null
    status: ReleaseStatus
    unpublishedBy: ReleaseUnpublishedBy | null
    isDemo: boolean
  } | null
  publishedAs: { track: { deletedAt: Date | null; moderationBlockedAt: Date | null } } | null
  changes: { id: string }[]
}

const liveRelease = (over: Partial<NonNullable<TrackRow['release']>> = {}) => ({
  id: 'rel-1',
  title: 'Live EP',
  cover: 'releases/rel-1.webp',
  deletedAt: null,
  status: ReleaseStatus.RELEASED,
  unpublishedBy: null,
  isDemo: false,
  ...over,
})

const row = (over: Partial<TrackRow> = {}): TrackRow => ({
  id: 'draft-1',
  title: 'Song',
  cover: null,
  owner: { username: 'nova' },
  release: liveRelease(),
  publishedAs: { track: { deletedAt: null, moderationBlockedAt: null } },
  changes: [],
  ...over,
})

const input = (over: Partial<MusicTracksDto> = {}): MusicTracksDto => ({ sort: 'updated', ...over })

describe('ArtistMusicService.tracks', () => {
  let service: ArtistMusicService

  const listWith = (rows: TrackRow[], total = rows.length) => {
    prismaMock.artistTrackDraft.findMany.mockResolvedValue(rows as never)
    prismaMock.artistTrackDraft.count.mockResolvedValue(total)
    return service.tracks(ARTIST, input())
  }

  beforeEach(() => {
    resetPrismaMock()
    service = new ArtistMusicService(prismaMock)
  })

  it('maps a recording of a live release that can still be renamed', async () => {
    const result = await listWith([row({ changes: [{ id: 'c1' }] })], 7)

    expect(result).toEqual({
      data: [
        {
          id: 'draft-1',
          title: 'Song',
          acceptsChanges: true,
          hasPendingChanges: true,
          cover: 'releases/rel-1.webp',
          artistName: 'nova',
          release: { id: 'rel-1', title: 'Live EP' },
        },
      ],
      total: 7,
      page: 1,
      limit: 20,
    })
  })

  it('keeps the recording cover over the release cover', async () => {
    const { data } = await listWith([row({ cover: 'own.webp' })])
    expect(data[0]?.cover).toBe('own.webp')
  })

  it('has no cover when neither the recording nor a live release has one', async () => {
    const { data } = await listWith([row({ release: null, publishedAs: null })])
    expect(data[0]).toMatchObject({ cover: null, release: null, acceptsChanges: false })
  })

  it('hides a deleted release and its cover', async () => {
    const { data } = await listWith([row({ release: liveRelease({ deletedAt: new Date() }) })])
    expect(data[0]).toMatchObject({ cover: null, release: null, acceptsChanges: false })
  })

  it('reports no pending changes when none are open', async () => {
    const { data } = await listWith([row()])
    expect(data[0]?.hasPendingChanges).toBe(false)
  })

  it.each([
    ['the release is a demo', row({ release: liveRelease({ isDemo: true }) })],
    [
      'the release is still a draft',
      row({ release: liveRelease({ status: ReleaseStatus.DRAFT }) }),
    ],
    ['the recording was never published', row({ publishedAs: null })],
    [
      'the published track was deleted',
      row({ publishedAs: { track: { deletedAt: new Date(), moderationBlockedAt: null } } }),
    ],
    [
      'the published track is blocked by moderation',
      row({ publishedAs: { track: { deletedAt: null, moderationBlockedAt: new Date() } } }),
    ],
  ])('refuses changes when %s', async (_case, record) => {
    const { data } = await listWith([record])
    expect(data[0]?.acceptsChanges).toBe(false)
  })

  it('accepts changes for a release the artist took offline', async () => {
    const release = liveRelease({
      status: ReleaseStatus.UNPUBLISHED,
      unpublishedBy: ReleaseUnpublishedBy.ARTIST,
    })
    const { data } = await listWith([row({ release })])
    expect(data[0]?.acceptsChanges).toBe(true)
  })

  it('asks only for the pending change, published track state and release fields it maps', async () => {
    await listWith([])
    const select = prismaMock.artistTrackDraft.findMany.mock.calls[0]?.[0]?.select
    expect(select).toEqual({
      id: true,
      title: true,
      version: true,
      status: true,
      duration: true,
      cover: true,
      previewUrl: true,
      isDemo: true,
      updatedAt: true,
      owner: { select: { username: true } },
      release: {
        select: {
          id: true,
          title: true,
          cover: true,
          deletedAt: true,
          status: true,
          unpublishedBy: true,
          isDemo: true,
        },
      },
      publishedAs: {
        select: { track: { select: { deletedAt: true, moderationBlockedAt: true } } },
      },
      changes: { where: { status: ReleaseChangeStatus.PENDING }, select: { id: true }, take: 1 },
    })
  })
})
