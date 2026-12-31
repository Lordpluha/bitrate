import { beforeEach, describe, expect, it } from '@jest/globals'
import { RELEASE_ERRORS } from '@modules/releases/errors'
import { NotFoundException } from '@nestjs/common'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { findOwnedRelease } from './find-owned-release'

const ARTIST = 'a0000000-0000-7000-8000-000000000001'
const RELEASE = 'b0000000-0000-7000-8000-000000000001'

describe('findOwnedRelease', () => {
  beforeEach(() => resetPrismaMock())

  it("reads the release date of the caller's own undeleted release", async () => {
    const release = { scheduledAt: new Date('2026-09-26T18:00:00Z'), publishedAt: null }
    prismaMock.release.findFirst.mockResolvedValue(release as never)
    await expect(findOwnedRelease(prismaMock, ARTIST, RELEASE)).resolves.toBe(release)
    expect(prismaMock.release.findFirst).toHaveBeenCalledWith({
      where: { id: RELEASE, ownerArtistId: ARTIST, deletedAt: null },
      select: { scheduledAt: true, publishedAt: true },
    })
  })

  it('reports another artist’s or a missing release as not found', async () => {
    prismaMock.release.findFirst.mockResolvedValue(null)
    const call = findOwnedRelease(prismaMock, ARTIST, RELEASE)
    await expect(call).rejects.toBeInstanceOf(NotFoundException)
    await expect(call).rejects.toThrow(RELEASE_ERRORS.NOT_FOUND)
  })
})
