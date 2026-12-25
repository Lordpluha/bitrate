import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { RELEASE_CONTRIBUTOR_SELECT } from './orm'
import { creditArtistAlone } from './release-solo-credit'

type Participant = { id: string; displayName: string }

const createContributor =
  jest.fn<(args: Prisma.ReleaseContributorCreateArgs) => Promise<Participant>>()
const createSplits = jest.fn<(args: Prisma.ReleaseSplitCreateManyArgs) => Promise<unknown>>()
const tx = {
  releaseContributor: { create: createContributor },
  releaseSplit: { createMany: createSplits },
} as unknown as Prisma.TransactionClient

const participant: Participant = { id: 'credit-1', displayName: 'nova' }

beforeEach(() => {
  jest.resetAllMocks()
  createContributor.mockResolvedValue(participant)
  createSplits.mockResolvedValue({ count: 1 })
})

describe('creditArtistAlone', () => {
  it('credits the artist as performer, composer and lyricist', async () => {
    await creditArtistAlone(tx, 'release-1', { id: 'artist-1', username: 'nova' })
    expect(createContributor).toHaveBeenCalledWith({
      data: {
        releaseId: 'release-1',
        artistId: 'artist-1',
        displayName: 'nova',
        roles: ['PERFORMER', 'COMPOSER', 'LYRICIST'],
      },
      select: RELEASE_CONTRIBUTOR_SELECT,
    })
  })

  it('gives the participant 100% of the master', async () => {
    await creditArtistAlone(tx, 'release-1', { id: 'artist-1', username: 'nova' })
    expect(createSplits).toHaveBeenCalledWith({
      data: [
        {
          releaseId: 'release-1',
          contributorId: 'credit-1',
          rightType: 'RECORDING',
          shareBasisPoints: 10_000,
        },
      ],
    })
  })

  it('returns the created participant', async () => {
    await expect(
      creditArtistAlone(tx, 'release-1', { id: 'artist-1', username: 'nova' }),
    ).resolves.toBe(participant)
  })
})
