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
  TRACK,
  VERSION,
} from './release-media.service.fixtures'

const ownedLookup = {
  where: { id: TRACK, releaseId: ID, ownerArtistId: OWNER, deletedAt: null },
  select: { audioKey: true },
}

describe('ReleaseMediaService.replaceTrackAudio', () => {
  it('attaches the new master, returns the recording and deletes the superseded object', async () => {
    const { prisma, tx, storage, service } = createReleaseMediaHarness()
    tx.artistTrackDraft.findFirst.mockResolvedValue({ audioKey: 'master/old.wav' } as never)
    tx.artistTrackDraft.update.mockResolvedValue({ id: TRACK, title: 'Demo' } as never)

    await expect(service.replaceTrackAudio(OWNER, ID, TRACK, undefined, VERSION)).resolves.toEqual({
      release: SUMMARY,
      track: { id: TRACK, title: 'Demo', hasAudio: true },
    })
    expect(tx.artistTrackDraft.findFirst).toHaveBeenCalledWith(ownedLookup)
    expect(tx.artistTrackDraft.update).toHaveBeenCalledWith({
      where: { id: TRACK },
      data: masterColumns(STORED_MASTER),
      select: TRACK_DRAFT_SELECT,
    })
    expect(prisma.artistTrackDraft.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          ownerArtistId: OWNER,
          releaseId: ID,
          id: { not: TRACK },
        }),
      }),
    )
    expect(lockData(tx)).toMatchObject({ accuracyConfirmedAt: null })
    expect(storage.deleteObject).toHaveBeenCalledTimes(1)
    expect(storage.deleteObject).toHaveBeenCalledWith('master/old.wav')
  })

  it('deletes nothing when the recording had no master before', async () => {
    const { storage, service } = createReleaseMediaHarness()

    await service.replaceTrackAudio(OWNER, ID, TRACK, undefined, VERSION)

    expect(storage.deleteObject).not.toHaveBeenCalled()
  })

  it('refuses to replace audio on a compilation and discards the new master', async () => {
    const { tx, storage, service } = createReleaseMediaHarness()
    tx.release.updateManyAndReturn.mockResolvedValue([{ ...SUMMARY, type: 'COMPILATION' }] as never)

    await expect(
      service.replaceTrackAudio(OWNER, ID, TRACK, undefined, VERSION),
    ).rejects.toMatchObject({ status: 409, message: RELEASE_ERRORS.COMPILATION_TRACK_LOCKED })
    expect(tx.artistTrackDraft.update).not.toHaveBeenCalled()
    expect(storage.deleteObject).toHaveBeenCalledWith(STORED_MASTER.key)
  })

  it('answers 404 for a missing recording and discards the new master', async () => {
    const { tx, storage, service } = createReleaseMediaHarness()
    tx.artistTrackDraft.findFirst.mockResolvedValue(null)

    await expect(
      service.replaceTrackAudio(OWNER, ID, TRACK, undefined, VERSION),
    ).rejects.toMatchObject({ status: 404, message: RELEASE_ERRORS.RECORDING_NOT_FOUND })
    expect(tx.artistTrackDraft.update).not.toHaveBeenCalled()
    expect(storage.deleteObject).toHaveBeenCalledWith(STORED_MASTER.key)
  })
})

describe('ReleaseMediaService.removeTrack', () => {
  it('soft-deletes the owned recording, clears its master and deletes the object', async () => {
    const { tx, storage, service } = createReleaseMediaHarness()
    tx.artistTrackDraft.findFirst.mockResolvedValue({ audioKey: 'master/old.wav' } as never)

    await expect(service.removeTrack(OWNER, ID, TRACK, VERSION)).resolves.toEqual({
      release: SUMMARY,
      trackId: TRACK,
    })
    expect(tx.artistTrackDraft.findFirst).toHaveBeenCalledWith(ownedLookup)
    expect(tx.artistTrackDraft.updateMany).toHaveBeenCalledWith({
      where: { id: TRACK, releaseId: ID, ownerArtistId: OWNER, deletedAt: null },
      data: {
        deletedAt: expect.any(Date),
        isrc: null,
        audioKey: null,
        audioFileName: null,
        audioContentType: null,
        audioSizeBytes: null,
        audioSha256: null,
        waveform: [],
        embeddedGenres: [],
        detectedGenres: [],
      },
    })
    expect(lockData(tx)).toMatchObject({ accuracyConfirmedAt: null })
    expect(storage.deleteObject).toHaveBeenCalledWith('master/old.wav')
  })

  it('deletes no object when the removed recording had no master', async () => {
    const { storage, service } = createReleaseMediaHarness()

    await service.removeTrack(OWNER, ID, TRACK, VERSION)

    expect(storage.deleteObject).not.toHaveBeenCalled()
  })

  it('answers 404 for a recording that is not the owner’s live one', async () => {
    const { tx, service } = createReleaseMediaHarness()
    tx.artistTrackDraft.findFirst.mockResolvedValue(null)

    await expect(service.removeTrack(OWNER, ID, TRACK, VERSION)).rejects.toMatchObject({
      status: 404,
      message: RELEASE_ERRORS.RECORDING_NOT_FOUND,
    })
    expect(tx.artistTrackDraft.updateMany).not.toHaveBeenCalled()
  })
})
