import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { ConflictException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import {
  assertDistinctCompilationAudio,
  compilationSourceWhere,
  lockCatalogueTracks,
  lockCompilationSources,
} from './compilation-source'
import { RELEASE_ERRORS } from './errors'

type OriginalRow = { trackId: string; draft: { audioSha256: string | null } | null }

const queryRaw = jest.fn<(query: Prisma.Sql) => Promise<unknown>>()
const count = jest.fn<(args: { where: Prisma.TrackWhereInput }) => Promise<number>>()
const findMany = jest.fn<(args: Prisma.ReleaseTrackFindManyArgs) => Promise<OriginalRow[]>>()
const tx = {
  $queryRaw: queryRaw,
  track: { count },
  releaseTrack: { findMany },
} as unknown as Prisma.TransactionClient

beforeEach(() => {
  jest.resetAllMocks()
  queryRaw.mockResolvedValue([])
})

describe('lockCatalogueTracks', () => {
  it('does not query without ids', async () => {
    await lockCatalogueTracks(tx, 'artist-1', [])
    expect(queryRaw).not.toHaveBeenCalled()
  })

  it('locks every requested id of the artist', async () => {
    await lockCatalogueTracks(tx, 'artist-1', ['t-1', 't-2'])
    expect(queryRaw).toHaveBeenCalledTimes(1)
    expect(queryRaw.mock.calls[0][0].values).toEqual(['artist-1', 't-1', 't-2'])
  })
})

describe('lockCompilationSources', () => {
  it('does nothing without ids', async () => {
    await lockCompilationSources(tx, 'artist-1', [])
    expect(queryRaw).not.toHaveBeenCalled()
    expect(count).not.toHaveBeenCalled()
  })

  it('counts the visible sources among the ids by default', async () => {
    count.mockResolvedValue(2)
    await expect(lockCompilationSources(tx, 'artist-1', ['t-1', 't-2'])).resolves.toBeUndefined()
    expect(queryRaw).toHaveBeenCalledTimes(1)
    const { where } = count.mock.calls[0][0]
    expect(where).toEqual({
      ...compilationSourceWhere('artist-1', true),
      publishedAt: { lte: expect.any(Date) },
      id: { in: ['t-1', 't-2'] },
    })
  })

  it('omits visibility when it is not required', async () => {
    count.mockResolvedValue(1)
    await lockCompilationSources(tx, 'artist-1', ['t-1'], false)
    expect(count.mock.calls[0][0].where).toEqual({
      ...compilationSourceWhere('artist-1', false),
      id: { in: ['t-1'] },
    })
  })

  it('rejects when a source is unavailable', async () => {
    count.mockResolvedValue(1)
    await expect(lockCompilationSources(tx, 'artist-1', ['t-1', 't-2'])).rejects.toThrow(
      new ConflictException(RELEASE_ERRORS.COMPILATION_SOURCE_UNAVAILABLE),
    )
  })
})

describe('assertDistinctCompilationAudio', () => {
  it('reads the original upload hash of each recording', async () => {
    findMany.mockResolvedValue([])
    await assertDistinctCompilationAudio(tx, 'artist-1', ['t-1'])
    expect(findMany).toHaveBeenCalledWith({
      where: {
        trackId: { in: ['t-1'] },
        reused: false,
        release: { ownerArtistId: 'artist-1' },
        draft: { sourceTrackId: null, audioSha256: { not: null } },
      },
      select: { trackId: true, draft: { select: { audioSha256: true } } },
    })
  })

  it('rejects two recordings with the same audio', async () => {
    findMany.mockResolvedValue([
      { trackId: 't-1', draft: { audioSha256: 'abc' } },
      { trackId: 't-2', draft: { audioSha256: 'abc' } },
    ])
    await expect(assertDistinctCompilationAudio(tx, 'artist-1', ['t-1', 't-2'])).rejects.toThrow(
      new ConflictException(RELEASE_ERRORS.AUDIO_DUPLICATE),
    )
  })

  it('accepts distinct audio, repeated links of one recording and missing hashes', async () => {
    findMany.mockResolvedValue([
      { trackId: 't-1', draft: { audioSha256: 'abc' } },
      { trackId: 't-1', draft: { audioSha256: 'abc' } },
      { trackId: 't-2', draft: { audioSha256: 'def' } },
      { trackId: 't-3', draft: null },
      { trackId: 't-4', draft: { audioSha256: null } },
      { trackId: 't-5', draft: { audioSha256: null } },
    ])
    await expect(
      assertDistinctCompilationAudio(tx, 'artist-1', ['t-1', 't-2', 't-3', 't-4', 't-5']),
    ).resolves.toBeUndefined()
  })
})
