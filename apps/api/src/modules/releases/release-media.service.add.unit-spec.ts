import { describe, expect, it } from '@jest/globals'
import { RELEASE_ERRORS } from './errors'
import { TRACK_DRAFT_SELECT } from './orm'
import { masterColumns } from './release-master'
import {
  createReleaseMediaHarness,
  ID,
  lockData,
  OWNER,
  STORED_MASTER,
  SUMMARY,
  VERSION,
} from './release-media.service.fixtures'

const input = { ...VERSION, title: 'New recording' }

describe('ReleaseMediaService.addTrack', () => {
  it.each([
    ['after the last active recording', 3, 4],
    ['first when the draft has none', null, 0],
    ['second after a recording at position zero', 0, 1],
  ])('places the recording %s', async (_case, max, position) => {
    const { tx, service } = createReleaseMediaHarness()
    tx.artistTrackDraft.aggregate.mockResolvedValue({ _max: { position: max } } as never)

    await service.addTrack(OWNER, ID, undefined, input)

    expect(tx.artistTrackDraft.aggregate).toHaveBeenCalledWith({
      where: { releaseId: ID, deletedAt: null },
      _max: { position: true },
    })
    expect(tx.artistTrackDraft.create).toHaveBeenCalledWith({
      data: {
        ownerArtistId: OWNER,
        releaseId: ID,
        title: 'New recording',
        position,
        ...masterColumns(STORED_MASTER),
      },
      select: TRACK_DRAFT_SELECT,
    })
  })

  it('returns the refreshed release and the new recording marked as having audio', async () => {
    const { tx, service } = createReleaseMediaHarness()
    tx.artistTrackDraft.create.mockResolvedValue({ id: 'recording-9', title: 'New' } as never)

    await expect(service.addTrack(OWNER, ID, undefined, input)).resolves.toEqual({
      release: SUMMARY,
      track: { id: 'recording-9', title: 'New', hasAudio: true },
    })
    expect(lockData(tx)).toMatchObject({ accuracyConfirmedAt: null })
  })

  it('counts only the live recordings of this compilation before refusing an upload', async () => {
    const { tx, service } = createReleaseMediaHarness()
    tx.release.updateManyAndReturn.mockResolvedValue([{ ...SUMMARY, type: 'COMPILATION' }] as never)
    // This draft is empty; any broader query would see other drafts' recordings.
    tx.artistTrackDraft.count.mockImplementation(((args?: {
      where?: { releaseId?: string; deletedAt?: null }
    }) =>
      Promise.resolve(
        args?.where?.releaseId === ID && args.where.deletedAt === null ? 0 : 5,
      )) as never)

    await expect(service.addTrack(OWNER, ID, undefined, input)).resolves.toMatchObject({
      track: { hasAudio: true },
    })
    expect(tx.artistTrackDraft.create).toHaveBeenCalled()
  })

  it('refuses an own upload into a compilation holding recordings and discards the master', async () => {
    const { tx, storage, service } = createReleaseMediaHarness()
    tx.release.updateManyAndReturn.mockResolvedValue([{ ...SUMMARY, type: 'COMPILATION' }] as never)
    tx.artistTrackDraft.count.mockResolvedValue(1)

    await expect(service.addTrack(OWNER, ID, undefined, input)).rejects.toMatchObject({
      status: 409,
      message: RELEASE_ERRORS.COMPILATION_ONLY_CATALOGUE,
    })
    expect(tx.artistTrackDraft.create).not.toHaveBeenCalled()
    expect(storage.deleteObject).toHaveBeenCalledWith(STORED_MASTER.key)
  })
})
