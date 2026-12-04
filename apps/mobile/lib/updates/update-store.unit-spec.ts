import { checkForUpdate, downloadUpdate, installUpdate } from './installer'
import { useUpdateStore } from './update-store'

jest.mock('./installer', () => ({ checkForUpdate: jest.fn(), downloadUpdate: jest.fn(), installUpdate: jest.fn() }))

const check = jest.mocked(checkForUpdate)
const download = jest.mocked(downloadUpdate)
const install = jest.mocked(installUpdate)
const initial = useUpdateStore.getState()
const state = () => useUpdateStore.getState()
const offer = { version: '3.2.0', url: 'https://example.test/bitrate.apk', notes: 'https://example.test/notes' }

beforeEach(() => {
  useUpdateStore.setState(initial, true)
  check.mockReset().mockResolvedValue(offer)
  download.mockReset().mockResolvedValue('content://update')
  install.mockReset().mockResolvedValue()
})

describe('update store', () => {
  it('offers a newer version without downloading it', async () => {
    await state().check('background')
    expect(state()).toMatchObject({ status: 'available', offer, dismissed: false })
    expect(download).not.toHaveBeenCalled()
  })

  it('reports the latest version and failures only to someone who asked', async () => {
    check.mockResolvedValue(null)
    await state().check('background')
    expect(state().status).toBe('idle')
    await state().check('manual')
    expect(state().status).toBe('up-to-date')

    check.mockRejectedValue(new Error('offline'))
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

    check.mockResolvedValue({ ...offer, version: '3.3.0' })
    await state().check('background')
    expect(state().dismissed).toBe(false)

    state().dismiss()
    await state().check('manual')
    expect(state().dismissed).toBe(false)
  })

  it('downloads with progress, then opens the installer only when asked', async () => {
    download.mockImplementation(async (_url, onProgress) => {
      onProgress(40)
      expect(state()).toMatchObject({ status: 'downloading', progress: 40 })
      return 'content://update'
    })
    await state().check('background')
    await state().download()
    expect(state().status).toBe('ready')
    expect(install).not.toHaveBeenCalled()

    await state().install()
    expect(install).toHaveBeenCalledWith('content://update')
  })

  it('keeps the downloaded update when the installer is cancelled or fails', async () => {
    await state().check('background')
    await state().download()
    await state().install()
    expect(state().status).toBe('ready')

    install.mockRejectedValueOnce(new Error('no installer'))
    await state().install()
    expect(state().status).toBe('install-failed')
    await state().install()
    expect(state().status).toBe('ready')
  })

  it('can retry a failed download and is not interrupted by a check', async () => {
    await state().check('background')
    download.mockRejectedValueOnce(new Error('network'))
    await state().download()
    expect(state().status).toBe('download-failed')
    await state().check('background')
    expect(check).toHaveBeenCalledTimes(1)
    await state().download()
    expect(state().status).toBe('ready')
  })
})
