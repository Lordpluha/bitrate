import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  draftRelease,
  RELEASE_ID,
  TRACK_ID,
} from '../ui/testing/releaseFixture'
import { useAudioUpload } from './useAudioUpload'

interface UploadArgs {
  id: string
  trackId?: string
  title?: string
  file: File
  expectedUpdatedAt: string
  onProgress: (percent: number | null) => void
}

const upload = {
  mutateAsync: vi.fn<(args: UploadArgs) => Promise<void>>(),
  reset: vi.fn(),
  isPending: false,
  error: null as Error | null,
}

vi.mock('@entities/release', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@entities/release')>()),
  useUploadTrack: () => upload,
}))

const wav = () => new File(['riff'], 'master.wav', { type: 'audio/wav' })

beforeEach(() => {
  upload.mutateAsync.mockReset().mockResolvedValue(undefined)
  upload.reset.mockReset()
  upload.isPending = false
  upload.error = null
})

const renderUpload = () =>
  renderHook(() => useAudioUpload('artist-1', draftRelease()))

describe('useAudioUpload send', () => {
  it('uploads against the version the dialog opened with and confirms', async () => {
    const { result } = renderUpload()
    const file = wav()
    let sent = false

    await act(async () => {
      sent = await result.current.send(file, { trackId: TRACK_ID })
    })

    expect(sent).toBe(true)
    expect(upload.mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        id: RELEASE_ID,
        trackId: TRACK_ID,
        file,
        expectedUpdatedAt: '2026-11-02T10:00:00.000Z',
      }),
    )
  })

  it('reports progress while uploading and clears it afterwards', async () => {
    let finish = () => {}
    upload.mutateAsync.mockImplementation(
      (args) =>
        new Promise<void>((resolve) => {
          args.onProgress(40)
          finish = () => resolve()
        }),
    )
    const { result } = renderUpload()
    let pending: Promise<boolean> = Promise.resolve(false)

    act(() => {
      pending = result.current.send(wav(), { title: 'Night drive' })
    })
    expect(result.current.progress).toBe(40)

    await act(async () => {
      finish()
      await pending
    })
    expect(result.current.progress).toBeNull()
  })

  it('starts progress at zero before the first byte is sent', () => {
    upload.mutateAsync.mockImplementation(() => new Promise<void>(() => {}))
    const { result } = renderUpload()

    act(() => {
      void result.current.send(wav(), {})
    })

    expect(result.current.progress).toBe(0)
  })

  it('answers false and clears progress when the upload fails', async () => {
    upload.mutateAsync.mockRejectedValue(new Error('conflict'))
    const { result } = renderUpload()
    let sent = true

    await act(async () => {
      sent = await result.current.send(wav(), {})
    })

    expect(sent).toBe(false)
    expect(result.current.progress).toBeNull()
  })

  it('exposes the upload state and reset to the dialog', () => {
    const error = new Error('too large')
    upload.isPending = true
    upload.error = error
    const { result } = renderUpload()

    expect(result.current.pending).toBe(true)
    expect(result.current.error).toBe(error)
    expect(result.current.reset).toBe(upload.reset)
    expect(result.current.file).toBeNull()
    expect(result.current.problem).toBeNull()
    expect(result.current.progress).toBeNull()
  })
})
