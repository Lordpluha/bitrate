import { beforeEach, describe, expect, it } from '@jest/globals'
import { ConflictException, NotFoundException } from '@nestjs/common'
import { prismaMock } from '@test/mocks'
import {
  CONTRIBUTOR,
  createReleaseCreditsHarness,
  ID,
  LOCKED,
  lockData,
  OWNER,
  PARTICIPANT,
  PARTICIPANT_ROW,
  VERSION,
} from './release-credits.service.fixtures'

const INPUT = { ...VERSION, displayName: 'Mira', roles: ['PERFORMER' as const] }
const CLEARED = { writersConfirmedAt: null, accuracyConfirmedAt: null }

describe('ReleaseCreditsService contributors', () => {
  let harness: ReturnType<typeof createReleaseCreditsHarness>

  beforeEach(() => {
    harness = createReleaseCreditsHarness()
  })

  describe('addContributor', () => {
    it('creates the credit on the release and returns only its wire fields', async () => {
      harness.tx.releaseContributor.create.mockResolvedValue(PARTICIPANT_ROW as never)
      await expect(harness.service.addContributor(OWNER, ID, INPUT)).resolves.toEqual({
        release: LOCKED,
        participant: PARTICIPANT,
      })
      expect(harness.tx.releaseContributor.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { releaseId: ID, displayName: 'Mira', roles: ['PERFORMER'] },
          select: expect.objectContaining({ id: true, displayName: true, roles: true }),
        }),
      )
      expect(lockData(harness.tx)).toEqual(expect.objectContaining(CLEARED))
    })
  })

  describe('contributor', () => {
    it('reads one credit of a visible release and splits it from the summary', async () => {
      prismaMock.release.findFirst.mockResolvedValue({
        ...LOCKED,
        contributors: [PARTICIPANT_ROW],
      } as never)
      await expect(harness.service.contributor(OWNER, ID, CONTRIBUTOR)).resolves.toEqual({
        release: LOCKED,
        participant: PARTICIPANT,
      })
      expect(prismaMock.release.findFirst).toHaveBeenCalledWith({
        where: { id: ID, ownerArtistId: OWNER, deletedAt: null },
        select: expect.objectContaining({
          contributors: expect.objectContaining({ where: { id: CONTRIBUTOR }, take: 1 }),
        }),
      })
    })

    it('is a 404 when the release is not visible', async () => {
      prismaMock.release.findFirst.mockResolvedValue(null)
      await expect(harness.service.contributor(OWNER, ID, CONTRIBUTOR)).rejects.toThrow(
        NotFoundException,
      )
    })

    it('is a 404 when the release has no such credit', async () => {
      prismaMock.release.findFirst.mockResolvedValue({ ...LOCKED, contributors: [] } as never)
      await expect(harness.service.contributor(OWNER, ID, CONTRIBUTOR)).rejects.toThrow(
        NotFoundException,
      )
    })
  })

  describe('updateContributor', () => {
    it('updates the credit of this release only and returns its wire fields', async () => {
      harness.tx.releaseContributor.updateManyAndReturn.mockResolvedValue([
        PARTICIPANT_ROW,
      ] as never)
      await expect(
        harness.service.updateContributor(OWNER, ID, CONTRIBUTOR, INPUT),
      ).resolves.toEqual({ release: LOCKED, participant: PARTICIPANT })
      expect(harness.tx.releaseContributor.updateManyAndReturn).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: CONTRIBUTOR, releaseId: ID },
          data: { displayName: 'Mira', roles: ['PERFORMER'] },
        }),
      )
      expect(lockData(harness.tx)).toEqual(expect.objectContaining(CLEARED))
    })

    it('is a 404 when no credit matched', async () => {
      harness.tx.releaseContributor.updateManyAndReturn.mockResolvedValue([])
      await expect(
        harness.service.updateContributor(OWNER, ID, CONTRIBUTOR, INPUT),
      ).rejects.toThrow(NotFoundException)
    })
  })

  describe('creditSelf', () => {
    const owner = { id: OWNER, username: 'mira' }

    it('credits the owner alone on a draft without credits', async () => {
      harness.tx.releaseContributor.count.mockResolvedValue(0)
      harness.tx.releaseContributor.create.mockResolvedValue(PARTICIPANT_ROW as never)
      await expect(harness.service.creditSelf(owner, ID, VERSION)).resolves.toEqual({
        release: LOCKED,
        participant: PARTICIPANT,
      })
      expect(harness.tx.releaseContributor.count).toHaveBeenCalledWith({
        where: { releaseId: ID },
      })
      expect(harness.tx.releaseContributor.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ artistId: OWNER }) }),
      )
      expect(lockData(harness.tx)).toEqual(expect.objectContaining(CLEARED))
    })

    it('refuses to overwrite existing credits', async () => {
      harness.tx.releaseContributor.count.mockResolvedValue(1)
      await expect(harness.service.creditSelf(owner, ID, VERSION)).rejects.toThrow(
        ConflictException,
      )
      expect(harness.tx.releaseContributor.create).not.toHaveBeenCalled()
    })
  })

  describe('removeContributor', () => {
    it('deletes the credit of this release only', async () => {
      harness.tx.releaseContributor.deleteMany.mockResolvedValue({ count: 1 })
      await expect(
        harness.service.removeContributor(OWNER, ID, CONTRIBUTOR, VERSION),
      ).resolves.toEqual({ release: LOCKED, contributorId: CONTRIBUTOR })
      expect(harness.tx.releaseContributor.deleteMany).toHaveBeenCalledWith({
        where: { id: CONTRIBUTOR, releaseId: ID },
      })
      expect(lockData(harness.tx)).toEqual(expect.objectContaining(CLEARED))
    })

    it('is a 404 when nothing was deleted', async () => {
      harness.tx.releaseContributor.deleteMany.mockResolvedValue({ count: 0 })
      await expect(
        harness.service.removeContributor(OWNER, ID, CONTRIBUTOR, VERSION),
      ).rejects.toThrow(NotFoundException)
    })
  })
})
