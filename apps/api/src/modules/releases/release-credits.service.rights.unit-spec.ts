import { beforeEach, describe, expect, it } from '@jest/globals'
import { BadRequestException } from '@nestjs/common'
import { ReleaseRightType } from '@prisma/client'
import {
  CONTRIBUTOR,
  createReleaseCreditsHarness,
  ID,
  LOCKED,
  lockData,
  OTHER_CONTRIBUTOR,
  OWNER,
  VERSION,
} from './release-credits.service.fixtures'

describe('ReleaseCreditsService rights and splits', () => {
  let harness: ReturnType<typeof createReleaseCreditsHarness>

  beforeEach(() => {
    harness = createReleaseCreditsHarness()
  })

  describe('updateRights', () => {
    it('stores the artist as master owner without a name and returns the locked release', async () => {
      await expect(
        harness.service.updateRights(OWNER, ID, { ...VERSION, masterOwner: { type: 'ARTIST' } }),
      ).resolves.toEqual(LOCKED)
      const data = lockData(harness.tx)
      expect(data.masterOwnerType).toBe('ARTIST')
      expect(data.masterOwnerName).toBeNull()
      expect(data).not.toHaveProperty('writersConfirmedAt')
    })

    it('stores the name of another master owner', async () => {
      await harness.service.updateRights(OWNER, ID, {
        ...VERSION,
        masterOwner: { type: 'OTHER', name: 'Label Ltd' },
      })
      const data = lockData(harness.tx)
      expect(data.masterOwnerType).toBe('OTHER')
      expect(data.masterOwnerName).toBe('Label Ltd')
    })

    it('clears the master owner when it is null', async () => {
      await harness.service.updateRights(OWNER, ID, { ...VERSION, masterOwner: null })
      const data = lockData(harness.tx)
      expect(data.masterOwnerType).toBeNull()
      expect(data.masterOwnerName).toBeNull()
    })

    it('stamps the writers confirmation when an older client confirms it', async () => {
      await harness.service.updateRights(OWNER, ID, {
        ...VERSION,
        masterOwner: null,
        writersConfirmed: true,
      })
      expect(lockData(harness.tx).writersConfirmedAt).toBeInstanceOf(Date)
    })

    it('clears the writers confirmation when an older client withdraws it', async () => {
      await harness.service.updateRights(OWNER, ID, {
        ...VERSION,
        masterOwner: null,
        writersConfirmed: false,
      })
      const data = lockData(harness.tx)
      expect(data).toHaveProperty('writersConfirmedAt')
      expect(data.writersConfirmedAt).toBeNull()
    })
  })

  describe('replaceSplits', () => {
    const shares = [
      { contributorId: CONTRIBUTOR, shareBasisPoints: 6000 },
      { contributorId: OTHER_CONTRIBUTOR, shareBasisPoints: 4000 },
    ]
    const input = { ...VERSION, rightType: ReleaseRightType.RECORDING, shares }

    it('replaces the shares of one right type and clears the accuracy confirmation', async () => {
      harness.tx.releaseContributor.count.mockResolvedValue(2)
      await expect(harness.service.replaceSplits(OWNER, ID, input)).resolves.toEqual({
        release: LOCKED,
        rightType: ReleaseRightType.RECORDING,
        shares,
      })
      expect(lockData(harness.tx)).toHaveProperty('accuracyConfirmedAt', null)
      expect(harness.tx.releaseContributor.count).toHaveBeenCalledWith({
        where: { releaseId: ID, id: { in: [CONTRIBUTOR, OTHER_CONTRIBUTOR] } },
      })
      expect(harness.tx.releaseSplit.deleteMany).toHaveBeenCalledWith({
        where: { releaseId: ID, rightType: ReleaseRightType.RECORDING },
      })
      expect(harness.tx.releaseSplit.createMany).toHaveBeenCalledWith({
        data: shares.map((share) => ({
          ...share,
          releaseId: ID,
          rightType: ReleaseRightType.RECORDING,
        })),
      })
    })

    it('rejects shares of contributors not credited on the release', async () => {
      harness.tx.releaseContributor.count.mockResolvedValue(1)
      await expect(harness.service.replaceSplits(OWNER, ID, input)).rejects.toThrow(
        BadRequestException,
      )
      expect(harness.tx.releaseSplit.deleteMany).not.toHaveBeenCalled()
      expect(harness.tx.releaseSplit.createMany).not.toHaveBeenCalled()
    })

    it('clears the right type without checking or creating anything for no shares', async () => {
      await expect(
        harness.service.replaceSplits(OWNER, ID, { ...input, shares: [] }),
      ).resolves.toEqual({ release: LOCKED, rightType: ReleaseRightType.RECORDING, shares: [] })
      expect(harness.tx.releaseContributor.count).not.toHaveBeenCalled()
      expect(harness.tx.releaseSplit.deleteMany).toHaveBeenCalledWith({
        where: { releaseId: ID, rightType: ReleaseRightType.RECORDING },
      })
      expect(harness.tx.releaseSplit.createMany).not.toHaveBeenCalled()
    })
  })
})
