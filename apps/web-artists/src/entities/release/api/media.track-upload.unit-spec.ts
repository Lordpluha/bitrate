import { uploadForm } from '@shared/api/uploadForm'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type TrackUploadRequest, uploadTrack } from './media'
import {
  audioFile,
  expectedUpdatedAt,
  id,
  otherTrackId,
  release,
  staleRelease,
  track,
  trackId,
  uploaded,
} from './media.fixture'

vi.mock('@shared/api/uploadForm', () => ({ uploadForm: vi.fn() }))

const uploadMock = vi.mocked(uploadForm)
const UNCONFIRMED = 'release.error.audioUnconfirmed'

afterEach(() => {
  vi.restoreAllMocks()
  uploadMock.mockReset()
})

const upload = (request: Partial<TrackUploadRequest> = {}) =>
  uploadTrack({ id, file: audioFile(), expectedUpdatedAt, ...request })
const sent = () => uploadMock.mock.calls[0]?.[0]

describe('uploadTrack, a new recording', () => {
  it('posts the titled audio and returns the confirmed result', async () => {
    uploadMock.mockResolvedValue(uploaded(201, { release, track }))
    const onProgress = vi.fn()

    await expect(upload({ title: 'Tusk', onProgress })).resolves.toEqual({
      release,
      track,
    })
    expect(uploadMock).toHaveBeenCalledWith({
      method: 'POST',
      path: `/api/v1/artists/me/releases/${id}/tracks`,
      form: expect.any(FormData),
      onProgress,
      signal: expect.any(AbortSignal),
    })
    const form = sent()?.form
    expect(form?.get('title')).toBe('Tusk')
    expect(form?.get('expectedUpdatedAt')).toBe(expectedUpdatedAt)
    expect(form?.get('audio')).toBeInstanceOf(File)
  })

  it('leaves the title out when none is given', async () => {
    uploadMock.mockResolvedValue(uploaded(201, { release, track }))
    await upload()
    expect(sent()?.form.has('title')).toBe(false)
  })

  it('accepts any recording id the API assigns', async () => {
    const added = { ...track, id: otherTrackId }
    uploadMock.mockResolvedValue(uploaded(201, { release, track: added }))
    await expect(upload({ title: 'Tusk' })).resolves.toEqual({
      release,
      track: added,
    })
  })
})

describe('uploadTrack, replacing a master', () => {
  it('puts the audio to the recording without a title', async () => {
    uploadMock.mockResolvedValue(uploaded(200, { release, track }))
    await expect(upload({ trackId, title: 'Ignored' })).resolves.toEqual({
      release,
      track,
    })
    expect(sent()?.method).toBe('PUT')
    expect(sent()?.path).toBe(
      `/api/v1/artists/me/releases/${id}/tracks/${trackId}/audio`,
    )
    expect(sent()?.form.has('title')).toBe(false)
    expect(sent()?.form.get('audio')).toBeInstanceOf(File)
  })

  it('does not confirm another recording', async () => {
    uploadMock.mockResolvedValue(
      uploaded(200, { release, track: { ...track, id: otherTrackId } }),
    )
    await expect(upload({ trackId })).rejects.toThrow(UNCONFIRMED)
  })
})

describe('uploadTrack, confirmation', () => {
  it.each([
    ['a body off the contract', { release }],
    [
      'a track without audio',
      { release, track: { ...track, hasAudio: false } },
    ],
    ['a malformed track', { release, track: { ...track, audioSizeBytes: -1 } }],
    ['a release that did not advance', { release: staleRelease, track }],
  ])('does not confirm %s', async (_label, body) => {
    uploadMock.mockResolvedValue(uploaded(200, body))
    await expect(upload({ title: 'Tusk' })).rejects.toThrow(UNCONFIRMED)
  })

  it.each([
    [413, 'release.error.fileTooLarge'],
    [422, 'release.error.audioDuplicate'],
    [400, 'release.error.audioInvalid'],
  ])('explains status %i', async (status, message) => {
    uploadMock.mockResolvedValue(uploaded(status, { message: 'failed' }))
    await expect(upload({ title: 'Tusk' })).rejects.toThrow(message)
  })
})
