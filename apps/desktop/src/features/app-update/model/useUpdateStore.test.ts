import { beforeEach, describe, expect, it, vi } from 'vitest'
import { checkForUpdate, downloadUpdate, installUpdate } from '@/shared/native/updateCommands'
import { useUpdateStore } from './useUpdateStore'

vi.mock('@/shared/native/updateCommands', () => ({
  checkForUpdate: vi.fn(),
  downloadUpdate: vi.fn(),
  installUpdate: vi.fn(),
}))

const initial = useUpdateStore.getState()
const state = () => useUpdateStore.getState()

beforeEach(() => {
  useUpdateStore.setState(initial, true)
  vi.mocked(checkForUpdate).mockReset().mockResolvedValue('3.2.0')
  vi.mocked(downloadUpdate).mockReset().mockResolvedValue()
  vi.mocked(installUpdate).mockReset().mockResolvedValue()
})

describe('useUpdateStore', () => {
  it('starts with nothing postponed', () => {
    expect(state()).toMatchObject({ status: 'idle', version: null, dismissed: false })
  })

  it('offers a newer version without downloading it', async () => {
    await state().check('background')
    expect(state()).toMatchObject({ status: 'available', version: '3.2.0', dismissed: false })
    expect(downloadUpdate).not.toHaveBeenCalled()
  })

  it('reports the latest version and failures only to someone who asked', async () => {
    vi.mocked(checkForUpdate).mockResolvedValue(null)
    await state().check('background')
    expect(state().status).toBe('idle')
    await state().check('manual')
    expect(state().status).toBe('up-to-date')

    vi.mocked(checkForUpdate).mockRejectedValue(new Error('offline'))
    await state().check('background')
    expect(state().status).toBe('idle')
    await state().check('manual')
    expect(state().status).toBe('check-failed')
  })

  it('keeps a postponed version hidden until a newer one or a manual check', async () => {
    await state().check('background')
    state().dismiss()
    await state().check('background')
    expect(state().dismissed).toBe(true)

    await state().check('manual')
    expect(state().dismissed).toBe(false)

    state().dismiss()
    vi.mocked(checkForUpdate).mockResolvedValue('3.3.0')
    await state().check('background')
    expect(state()).toMatchObject({ version: '3.3.0', dismissed: false })
  })

  it('keeps an offer when a later background check fails', async () => {
    await state().check('background')
    vi.mocked(checkForUpdate).mockRejectedValue(new Error('offline'))
    await state().check('background')
    expect(state()).toMatchObject({ status: 'available', version: '3.2.0' })
  })

  it('downloads with progress, then waits for the restart', async () => {
    await state().check('background')
    const download = state().download()
    state().setProgress(40)
    expect(state()).toMatchObject({ status: 'downloading', progress: 40 })
    await download
    expect(state().status).toBe('ready')
    expect(installUpdate).not.toHaveBeenCalled()
  })

  it('does not check again while an update is downloading or ready', async () => {
    await state().check('background')
    await state().download()
    await state().check('background')
    expect(checkForUpdate).toHaveBeenCalledTimes(1)
    expect(state().status).toBe('ready')
  })

  it('ignores a background answer that arrives after the download began', async () => {
    await state().check('background')
    let answer: (version: string | null) => void = () => undefined
    vi.mocked(checkForUpdate).mockReturnValueOnce(
      new Promise((resolve) => {
        answer = resolve
      }),
    )
    const lateCheck = state().check('background')
    await state().download()
    answer('3.2.0')
    await lateCheck
    expect(state().status).toBe('ready')
  })

  it('ignores a failed manual check that settles after the download began', async () => {
    let fail: (reason: Error) => void = () => undefined
    vi.mocked(checkForUpdate).mockReturnValueOnce(
      new Promise((_, reject) => {
        fail = reject
      }),
    )
    const lateCheck = state().check('manual')
    await state().download()
    fail(new Error('offline'))
    await lateCheck
    expect(state().status).toBe('ready')
  })

  it('shows a postponed offer again once the listener starts the download', async () => {
    await state().check('background')
    state().dismiss()
    const download = state().download()
    expect(state().dismissed).toBe(false)
    await download
  })

  it('can retry a failed download and a declined installation', async () => {
    await state().check('background')
    vi.mocked(downloadUpdate).mockRejectedValueOnce(new Error('network'))
    await state().download()
    expect(state().status).toBe('download-failed')
    await state().download()
    expect(state().status).toBe('ready')

    vi.mocked(installUpdate).mockRejectedValueOnce(new Error('declined'))
    await state().install()
    expect(state().status).toBe('install-failed')
    await state().install()
    expect(state().status).toBe('installing')
  })
})
