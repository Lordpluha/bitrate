import { checkForUpdate, downloadUpdate, installUpdate } from './installer'
import { useUpdateStore } from './update-store'

jest.mock('./installer', () => ({ checkForUpdate: jest.fn(), downloadUpdate: jest.fn(), installUpdate: jest.fn() }))

const check = jest.mocked(checkForUpdate)
const download = jest.mocked(downloadUpdate)
const install = jest.mocked(installUpdate)
const initial = useUpdateStore.getState()
const state = () => useUpdateStore.getState()

type Deferred<T> = { promise: Promise<T>; resolve: (value: T) => void; reject: (reason: Error) => void }

const deferred = <T>(): Deferred<T> => {
  let resolve: (value: T) => void = () => undefined
  let reject: (reason: Error) => void = () => undefined
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}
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

  it('starts idle with nothing offered or postponed', () => {
    expect(state()).toMatchObject({ status: 'idle', offer: null, progress: null, packageUri: null, dismissed: false })
  })

  it('offers a version even when an earlier "Later" had nothing to compare with', async () => {
    useUpdateStore.setState({ dismissed: true })
    await state().check('background')
    expect(state()).toMatchObject({ status: 'available', offer, dismissed: false })
  })

  it('keeps an offer on screen when a background check fails', async () => {
    useUpdateStore.setState({ status: 'available', offer })
    check.mockRejectedValue(new Error('offline'))
    await state().check('background')
    expect(state()).toMatchObject({ status: 'available', offer })
  })

  it('does not let a late manual answer replace a download the listener started', async () => {
    useUpdateStore.setState({ status: 'available', offer })
    const answer = deferred<typeof offer | null>()
    check.mockReturnValue(answer.promise)
    download.mockReturnValue(new Promise<string>(() => undefined))
    const checking = state().check('manual')
    void state().download()
    answer.resolve(null)
    await checking
    expect(state().status).toBe('downloading')
  })

  it('does not report a failed manual check over a started download', async () => {
    useUpdateStore.setState({ status: 'available', offer })
    const answer = deferred<typeof offer | null>()
    check.mockReturnValue(answer.promise)
    download.mockReturnValue(new Promise<string>(() => undefined))
    const checking = state().check('manual')
    void state().download()
    answer.reject(new Error('offline'))
    await checking
    expect(state().status).toBe('downloading')
  })

  it('does not let a late background answer replace a download the listener started', async () => {
    useUpdateStore.setState({ status: 'available', offer })
    const answer = deferred<typeof offer | null>()
    check.mockReturnValue(answer.promise)
    download.mockReturnValue(new Promise<string>(() => undefined))
    const checking = state().check('background')
    void state().download()
    answer.resolve({ ...offer, version: '3.3.0' })
    await checking
    expect(state()).toMatchObject({ status: 'downloading', offer })
  })

  it('does nothing without an offer or a downloaded package', async () => {
    await state().download()
    await state().install()
    expect(state().status).toBe('idle')
    expect(download).not.toHaveBeenCalled()
    expect(install).not.toHaveBeenCalled()
  })

  it('clears a postponed offer once the download starts', async () => {
    useUpdateStore.setState({ status: 'available', offer, dismissed: true })
    let during: boolean | undefined
    download.mockImplementation(async () => {
      during = state().dismissed
      return 'content://update'
    })
    await state().download()
    expect(during).toBe(false)
  })

  it('shows the installer as opening while it runs', async () => {
    useUpdateStore.setState({ status: 'ready', offer, packageUri: 'content://update' })
    let during: string | undefined
    install.mockImplementation(async () => {
      during = state().status
    })
    await state().install()
    expect(during).toBe('installing')
  })
})
