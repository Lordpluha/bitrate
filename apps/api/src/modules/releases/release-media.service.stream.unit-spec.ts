import { Readable } from 'node:stream'
import { describe, expect, it } from '@jest/globals'
import { RELEASE_ERRORS } from './errors'
import { createReleaseMediaHarness, ID, OWNER, TRACK } from './release-media.service.fixtures'

const NOT_FOUND = { status: 404, message: RELEASE_ERRORS.AUDIO_NOT_FOUND }
const ownDraft = {
  audioKey: 'master/own.flac',
  audioContentType: 'audio/flac',
  sourceTrackId: null,
}
const reused = { audioKey: null, audioContentType: null, sourceTrackId: 'source-track' }

/** A harness whose draft is a reused recording backed by the given origin row. */
function reusedHarness(origin: unknown) {
  const harness = createReleaseMediaHarness()
  harness.prisma.artistTrackDraft.findFirst.mockResolvedValue(reused as never)
  harness.prisma.track.findFirst.mockResolvedValue({ id: 'source-track' } as never)
  harness.prisma.releaseTrack.findFirst.mockResolvedValue(origin as never)
  return harness
}

describe('ReleaseMediaService.audioStream', () => {
  it('streams the owner’s own master with its stored content type and range', async () => {
    const { prisma, storage, service } = createReleaseMediaHarness()
    prisma.artistTrackDraft.findFirst.mockResolvedValue(ownDraft as never)
    const stream = Readable.from([])
    storage.getObjectStream.mockResolvedValue({ stream, contentType: 'application/octet-stream' })

    await expect(service.audioStream(OWNER, ID, TRACK, 'bytes=0-9')).resolves.toEqual({
      stream,
      contentType: 'audio/flac',
    })
    expect(storage.getObjectStream).toHaveBeenCalledWith('master/own.flac', 'bytes=0-9')
    expect(prisma.artistTrackDraft.findFirst).toHaveBeenCalledWith({
      where: {
        id: TRACK,
        releaseId: ID,
        ownerArtistId: OWNER,
        deletedAt: null,
        release: { deletedAt: null },
      },
      select: { audioKey: true, audioContentType: true, sourceTrackId: true },
    })
    expect(prisma.track.findFirst).not.toHaveBeenCalled()
  })

  it('falls back to the storage content type when none was stored', async () => {
    const { prisma, storage, service } = createReleaseMediaHarness()
    prisma.artistTrackDraft.findFirst.mockResolvedValue({
      ...ownDraft,
      audioContentType: null,
    } as never)
    storage.getObjectStream.mockResolvedValue({ stream: Readable.from([]), contentType: 'audio/x' })

    await expect(service.audioStream(OWNER, ID, TRACK)).resolves.toMatchObject({
      contentType: 'audio/x',
    })
  })

  it.each([
    ['the recording is missing', null],
    ['the recording has no master', { ...ownDraft, audioKey: null }],
  ])('answers 404 without touching storage when %s', async (_case, draft) => {
    const { prisma, storage, service } = createReleaseMediaHarness()
    prisma.artistTrackDraft.findFirst.mockResolvedValue(draft as never)

    await expect(service.audioStream(OWNER, ID, TRACK)).rejects.toMatchObject(NOT_FOUND)
    expect(storage.getObjectStream).not.toHaveBeenCalled()
  })

  it('answers 404 when storage no longer holds the master', async () => {
    const { prisma, storage, service } = createReleaseMediaHarness()
    prisma.artistTrackDraft.findFirst.mockResolvedValue(ownDraft as never)
    storage.getObjectStream.mockRejectedValue(new Error('NoSuchKey'))

    await expect(service.audioStream(OWNER, ID, TRACK)).rejects.toMatchObject(NOT_FOUND)
  })

  it('looks up the original master through the owner’s available source recording', async () => {
    const origin = {
      draft: {
        audioKey: 'master/origin.wav',
        audioContentType: 'audio/wav',
        sourceTrackId: null,
        deletedAt: null,
      },
    }
    const { prisma, storage, service } = reusedHarness(origin)
    storage.getObjectStream.mockResolvedValue({ stream: Readable.from([]) })

    await expect(service.audioStream(OWNER, ID, TRACK)).resolves.toMatchObject({
      contentType: 'audio/wav',
    })
    expect(prisma.track.findFirst).toHaveBeenCalledWith({
      where: expect.objectContaining({
        artistId: OWNER,
        deletedAt: null,
        processingStatus: 'READY',
        id: 'source-track',
      }),
      select: { id: true },
    })
    expect(prisma.releaseTrack.findFirst).toHaveBeenCalledWith({
      where: { trackId: 'source-track', reused: false, release: { ownerArtistId: OWNER } },
      select: {
        draft: {
          select: { audioKey: true, audioContentType: true, sourceTrackId: true, deletedAt: true },
        },
      },
    })
  })

  it('answers 404 when the source recording is no longer available', async () => {
    const { prisma, storage, service } = reusedHarness(null)
    prisma.track.findFirst.mockResolvedValue(null)

    await expect(service.audioStream(OWNER, ID, TRACK)).rejects.toMatchObject(NOT_FOUND)
    expect(prisma.releaseTrack.findFirst).not.toHaveBeenCalled()
    expect(storage.getObjectStream).not.toHaveBeenCalled()
  })

  it.each([
    ['no original release row exists', null],
    ['the original row has no draft', { draft: null }],
    [
      'the original draft was removed',
      {
        draft: {
          audioKey: 'master/origin.wav',
          audioContentType: 'audio/wav',
          sourceTrackId: null,
          deletedAt: new Date('2026-11-01T00:00:00Z'),
        },
      },
    ],
  ])('answers 404 when %s', async (_case, origin) => {
    const { storage, service } = reusedHarness(origin)

    await expect(service.audioStream(OWNER, ID, TRACK)).rejects.toMatchObject(NOT_FOUND)
    expect(storage.getObjectStream).not.toHaveBeenCalled()
  })
})
