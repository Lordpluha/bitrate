import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { draftRelease } from '../ui/testing/releaseFixture'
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
const mp3 = () => new File(['id3'], 'master.mp3', { type: 'audio/aac' })

beforeEach(() => {
  upload.mutateAsync.mockReset().mockResolvedValue(undefined)
  upload.reset.mockReset()
  upload.isPending = false
  upload.error = null
})

const renderUpload = (onChosen?: (file: File) => void) =>
  renderHook(() => useAudioUpload('artist-1', draftRelease(), onChosen))

describe('useAudioUpload choose', () => {
  it('keeps a valid file, clears the previous upload error and tells the dialog', () => {
    const onChosen = vi.fn()
    const { result } = renderUpload(onChosen)
    const file = wav()

    act(() => result.current.choose(file))

    expect(result.current.file).toBe(file)
    expect(result.current.problem).toBeNull()
    expect(upload.reset).toHaveBeenCalledTimes(1)
    expect(onChosen).toHaveBeenCalledWith(file)
  })

  it('explains what is wrong with an unsupported file', () => {
    const { result } = renderUpload()

    act(() => result.current.choose(mp3()))

    expect(result.current.problem).toBe('media.audioType')
  })

  it('clears the file and its problem without telling the dialog', () => {
    const onChosen = vi.fn()
    const { result } = renderUpload(onChosen)
    act(() => result.current.choose(mp3()))
    onChosen.mockClear()

    act(() => result.current.choose(null))

    expect(result.current.file).toBeNull()
    expect(result.current.problem).toBeNull()
    expect(onChosen).not.toHaveBeenCalled()
  })

  it('works without an onChosen callback', () => {
    const { result } = renderUpload()

    expect(() => act(() => result.current.choose(wav()))).not.toThrow()
  })
})

describe('useAudioUpload validFile', () => {
  it('asks for a file when none was chosen', () => {
    const { result } = renderUpload()
    let valid: File | null = wav()

    act(() => {
      valid = result.current.validFile()
    })

    expect(valid).toBeNull()
    expect(result.current.problem).toBe('media.chooseAudio')
  })

  it('returns the chosen file when it can be uploaded', () => {
    const { result } = renderUpload()
    const file = wav()
    act(() => result.current.choose(file))
    let valid: File | null = null

    act(() => {
      valid = result.current.validFile()
    })

    expect(valid).toBe(file)
    expect(result.current.problem).toBeNull()
  })

  it('refuses an unsupported file and explains why', () => {
    const { result } = renderUpload()
    act(() => result.current.choose(mp3()))
    let valid: File | null = wav()

    act(() => {
      valid = result.current.validFile()
    })

    expect(valid).toBeNull()
    expect(result.current.problem).toBe('media.audioType')
  })
})
