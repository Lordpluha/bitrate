import { describe, expect, it } from '@jest/globals'
import { RELEASE_ERRORS } from './errors'
import {
  createReleaseMediaHarness,
  ID,
  lockData,
  OWNER,
  SUMMARY,
  VERSION,
} from './release-media.service.fixtures'

const A = '0199aee0-0000-7000-8000-0000000000a1'
const B = '0199aee0-0000-7000-8000-0000000000b2'
const C = '0199aee0-0000-7000-8000-0000000000c3'

describe('ReleaseMediaService.reorderTracks', () => {
  it('writes the new order and returns it with the locked draft', async () => {
    const { tx, service } = createReleaseMediaHarness()
    tx.artistTrackDraft.findMany.mockResolvedValue([{ id: A }, { id: B }] as never)

    await expect(
      service.reorderTracks(OWNER, ID, { ...VERSION, trackIds: [B, A] }),
    ).resolves.toEqual({ release: SUMMARY, trackIds: [B, A] })
    expect(tx.artistTrackDraft.findMany).toHaveBeenCalledWith({
      where: { releaseId: ID, ownerArtistId: OWNER, deletedAt: null },
      select: { id: true },
    })
    expect(lockData(tx)).toMatchObject({ accuracyConfirmedAt: null })
    expect(tx.$executeRaw).toHaveBeenCalledTimes(1)
  })

  it('accepts a draft with a single recording', async () => {
    const { tx, service } = createReleaseMediaHarness()
    tx.artistTrackDraft.findMany.mockResolvedValue([{ id: A }] as never)

    await expect(
      service.reorderTracks(OWNER, ID, { ...VERSION, trackIds: [A] }),
    ).resolves.toMatchObject({ trackIds: [A] })
    expect(tx.$executeRaw).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['omits an active recording', [A]],
    ['names a recording that is not active on the draft', [A, C]],
    ['names more recordings than are active', [A, B, C]],
  ])('rejects an order that %s without writing', async (_case, trackIds) => {
    const { tx, service } = createReleaseMediaHarness()
    tx.artistTrackDraft.findMany.mockResolvedValue([{ id: A }, { id: B }] as never)

    await expect(service.reorderTracks(OWNER, ID, { ...VERSION, trackIds })).rejects.toMatchObject({
      status: 422,
      message: RELEASE_ERRORS.TRACK_ORDER_MISMATCH,
    })
    expect(tx.$executeRaw).not.toHaveBeenCalled()
  })
})
