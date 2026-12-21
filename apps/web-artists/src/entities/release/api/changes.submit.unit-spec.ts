import { uploadForm } from '@shared/api/uploadForm'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  type SubmitReleaseChangesRequest,
  submitReleaseChanges,
} from './changes'
import { changeRequest, otherId, releaseId } from './changes.fixture'

vi.mock('@shared/api/uploadForm', () => ({ uploadForm: vi.fn() }))

const uploadMock = vi.mocked(uploadForm)
const COVER_TIMEOUT_MS = 5 * 60_000

afterEach(() => {
  vi.restoreAllMocks()
  uploadMock.mockReset()
})

function upload(status: number, data: unknown) {
  uploadMock.mockResolvedValue({
    status,
    ok: status >= 200 && status < 300,
    data,
  })
}

const submit = (request: Omit<SubmitReleaseChangesRequest, 'id'>) =>
  submitReleaseChanges({ id: releaseId, ...request })

const sentForm = () => uploadMock.mock.calls[0]?.[0].form

describe('submitReleaseChanges, the upload', () => {
  it('posts every proposed change and confirms the request', async () => {
    upload(201, changeRequest)
    const timeout = vi.spyOn(AbortSignal, 'timeout')
    const cover = new File(['img'], 'cover.png', { type: 'image/png' })
    const recordings = [{ id: otherId, title: 'Track' }]

    await expect(
      submit({ title: 'New title', recordings, cover }),
    ).resolves.toEqual(changeRequest)
    expect(uploadMock).toHaveBeenCalledWith({
      method: 'POST',
      path: `/api/v1/artists/me/releases/${releaseId}/changes`,
      form: expect.any(FormData),
      signal: expect.any(AbortSignal),
    })
    expect(timeout).toHaveBeenCalledWith(COVER_TIMEOUT_MS)
    const form = sentForm()
    expect(form?.get('title')).toBe('New title')
    expect(form?.get('recordings')).toBe(JSON.stringify(recordings))
    expect(form?.get('cover')).toBeInstanceOf(File)
  })

  it('sends an empty title but leaves out what was not proposed', async () => {
    upload(201, changeRequest)
    await submit({ title: '', recordings: [] })
    const form = sentForm()
    expect(form?.get('title')).toBe('')
    expect(form?.has('recordings')).toBe(false)
    expect(form?.has('cover')).toBe(false)
  })

  it('leaves out a title that was not proposed', async () => {
    upload(201, changeRequest)
    await submit({})
    expect(sentForm()?.has('title')).toBe(false)
  })

  it('reports a cover that is too large', async () => {
    upload(413, null)
    await expect(submit({ title: 'x' })).rejects.toThrow(
      'release.error.fileTooLarge',
    )
  })
})

describe('submitReleaseChanges, the answer', () => {
  it('does not confirm a request for another release', async () => {
    upload(201, { ...changeRequest, releaseId: otherId })
    await expect(submit({ title: 'x' })).rejects.toThrow(
      'releaseChanges.error.unconfirmed',
    )
  })

  it('does not confirm a body that does not match the contract', async () => {
    upload(201, { releaseId })
    await expect(submit({ title: 'x' })).rejects.toThrow(
      'releaseChanges.error.unconfirmed',
    )
  })

  it('explains an invalid proposal', async () => {
    upload(400, { message: 'Bad request' })
    await expect(submit({ title: 'x' })).rejects.toThrow(
      'releaseChanges.error.invalid',
    )
  })

  it.each([
    ['errors.release.changes_not_allowed', 'releaseChanges.error.notAllowed'],
    ['errors.release.change_unchanged', 'releaseChanges.error.unchanged'],
    [
      'errors.release.change_already_pending',
      'releaseChanges.error.alreadyPending',
    ],
    ['errors.release.recording_locked', 'releaseChanges.error.recordingLocked'],
    ['errors.release.unknown', 'releaseChanges.error.conflict'],
  ])('explains the conflict %s', async (code, message) => {
    upload(409, { code })
    await expect(submit({ title: 'x' })).rejects.toThrow(message)
  })

  it('explains a conflict without an error code', async () => {
    upload(409, { message: 'Conflict' })
    await expect(submit({ title: 'x' })).rejects.toThrow(
      'releaseChanges.error.conflict',
    )
  })
})
