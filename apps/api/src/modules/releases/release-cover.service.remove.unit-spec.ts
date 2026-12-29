import { beforeEach, describe, expect, it } from '@jest/globals'
import {
  createReleaseCoverHarness,
  ID,
  LOCKED,
  OLD_NAME,
  OWNER,
  VERSION,
} from './release-cover.service.fixtures'

describe('ReleaseCoverService.removeCover', () => {
  let harness: ReturnType<typeof createReleaseCoverHarness>

  beforeEach(() => {
    harness = createReleaseCoverHarness()
  })

  it('clears the cover under the draft lock and returns the locked release', async () => {
    await expect(harness.service.removeCover(OWNER, ID, VERSION)).resolves.toEqual({
      release: LOCKED,
      cover: null,
    })
    expect(harness.tx.release.updateManyAndReturn).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: ID, ownerArtistId: OWNER }),
        data: expect.objectContaining({ cover: null }),
      }),
    )
  })

  it('deletes the previously uploaded cover', async () => {
    await harness.service.removeCover(OWNER, ID, VERSION)
    expect(harness.storage.deleteObject).toHaveBeenCalledWith(`releases/covers/${OLD_NAME}`)
  })

  it('deletes nothing when the release had no cover', async () => {
    harness.tx.release.findFirst.mockResolvedValue({ cover: null } as never)
    await harness.service.removeCover(OWNER, ID, VERSION)
    expect(harness.storage.deleteObject).not.toHaveBeenCalled()
  })

  it('deletes nothing when the release is not found before the lock', async () => {
    harness.tx.release.findFirst.mockResolvedValue(null)
    await expect(harness.service.removeCover(OWNER, ID, VERSION)).resolves.toEqual({
      release: LOCKED,
      cover: null,
    })
    expect(harness.storage.deleteObject).not.toHaveBeenCalled()
  })

  it('keeps an external cover in storage', async () => {
    harness.tx.release.findFirst.mockResolvedValue({
      cover: 'https://cdn.example.com/a.png',
    } as never)
    await harness.service.removeCover(OWNER, ID, VERSION)
    expect(harness.storage.deleteObject).not.toHaveBeenCalled()
  })
})
