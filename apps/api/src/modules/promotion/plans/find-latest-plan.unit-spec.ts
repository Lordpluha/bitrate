import { beforeEach, describe, expect, it } from '@jest/globals'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { findLatestPlan } from './find-latest-plan'

const RELEASE = 'b0000000-0000-7000-8000-000000000001'

describe('findLatestPlan', () => {
  beforeEach(() => resetPrismaMock())

  it('reads the newest version of this release with its id, version and status', async () => {
    const latest = { id: 'plan-2', version: 2, status: 'READY' }
    prismaMock.promotionPlan.findFirst.mockResolvedValue(latest as never)
    await expect(findLatestPlan(prismaMock, RELEASE)).resolves.toBe(latest)
    expect(prismaMock.promotionPlan.findFirst).toHaveBeenCalledWith({
      where: { releaseId: RELEASE },
      orderBy: { version: 'desc' },
      select: { id: true, version: true, status: true },
    })
  })

  it('returns null before the first generation', async () => {
    prismaMock.promotionPlan.findFirst.mockResolvedValue(null)
    await expect(findLatestPlan(prismaMock, RELEASE)).resolves.toBeNull()
  })
})
