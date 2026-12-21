type InstallerModule = typeof import('./installer.android')
type DownloadProgress = { bytesWritten: number; totalBytes: number }
type DownloadOptions = { idempotent?: boolean; onProgress?: (event: DownloadProgress) => void }
type LoadInput = { dev?: boolean; url?: string }

const MANIFEST_URL = 'https://example.test/latest-android.json'
const releases = 'https://github.com/owner/repo/releases'
const newer = {
  version: '3.2.0',
  url: `${releases}/download/v3.2.0/Bitrate-3.2.0-android.apk`,
  notes: `${releases}/tag/v3.2.0`,
}

const mockConstants: { expoConfig: { version?: string } | null } = { expoConfig: { version: '3.1.0' } }
class MockFile {
  constructor(
    readonly directory: string,
    readonly name: string,
  ) {}
  static downloadFileAsync = jest.fn(async (_url: string, _destination: MockFile, _options: DownloadOptions) => ({
    contentUri: 'content://cache/bitrate-update.apk',
  }))
}
const mockFileSystem = { File: MockFile, Paths: { cache: 'file:///cache' } }
const mockStartActivity = jest.fn(async (_action: string, _params: object) => ({ resultCode: 0 }))

jest.mock('expo-constants', () => ({ __esModule: true, default: mockConstants }))
jest.mock('expo-file-system', () => mockFileSystem)
jest.mock('expo-intent-launcher', () => ({ startActivityAsync: mockStartActivity }))

const ORIGINAL_URL = process.env.EXPO_PUBLIC_UPDATE_MANIFEST_URL
const ORIGINAL_DEV: unknown = Reflect.get(globalThis, '__DEV__')
const ORIGINAL_FETCH: unknown = Reflect.get(globalThis, 'fetch')
const fetchMock = jest.fn(async (_url: string, _init: object) => ({
  ok: true,
  status: 200,
  json: async (): Promise<unknown> => newer,
}))

function load({ dev = false, url = MANIFEST_URL }: LoadInput = {}): InstallerModule {
  Reflect.set(globalThis, '__DEV__', dev)
  process.env.EXPO_PUBLIC_UPDATE_MANIFEST_URL = url
  const loaded: { installer?: InstallerModule } = {}
  jest.isolateModules(() => {
    loaded.installer = jest.requireActual<InstallerModule>('./installer.android')
  })
  if (!loaded.installer) throw new Error('installer did not load')
  return loaded.installer
}

beforeEach(() => {
  mockConstants.expoConfig = { version: '3.1.0' }
  fetchMock.mockClear()
  MockFile.downloadFileAsync.mockClear()
  mockStartActivity.mockClear()
  Reflect.set(globalThis, 'fetch', fetchMock)
})

afterEach(() => {
  Reflect.set(globalThis, '__DEV__', ORIGINAL_DEV)
  Reflect.set(globalThis, 'fetch', ORIGINAL_FETCH)
  // Assigning `undefined` to `process.env` stores the string "undefined".
  if (ORIGINAL_URL === undefined) delete process.env.EXPO_PUBLIC_UPDATE_MANIFEST_URL
  else process.env.EXPO_PUBLIC_UPDATE_MANIFEST_URL = ORIGINAL_URL
})

describe('canUpdate', () => {
  it('is on only for a release build that knows its manifest', () => {
    expect(load().canUpdate).toBe(true)
    expect(load({ dev: true }).canUpdate).toBe(false)
    expect(load({ url: '' }).canUpdate).toBe(false)
  })
})

describe('checkForUpdate', () => {
  it('offers the newer release from an uncached manifest', async () => {
    await expect(load().checkForUpdate()).resolves.toEqual(newer)
    expect(fetchMock).toHaveBeenCalledWith(MANIFEST_URL, { cache: 'no-store' })
  })

  it('offers nothing when the installed version is the latest', async () => {
    mockConstants.expoConfig = { version: '3.2.0' }
    await expect(load().checkForUpdate()).resolves.toBeNull()
  })

  it('does not ask a development build or one without a manifest', async () => {
    await expect(load({ dev: true }).checkForUpdate()).resolves.toBeNull()
    await expect(load({ url: '' }).checkForUpdate()).resolves.toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('does not ask when the installed version is unknown', async () => {
    mockConstants.expoConfig = {}
    await expect(load().checkForUpdate()).resolves.toBeNull()
    mockConstants.expoConfig = null
    await expect(load().checkForUpdate()).resolves.toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('fails with the status of a rejected request', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 404, json: async () => ({ message: 'Not Found' }) })
    await expect(load().checkForUpdate()).rejects.toThrow('404')
  })
})

describe('downloadUpdate', () => {
  it('downloads the package into the cache and returns its content URI', async () => {
    await expect(load().downloadUpdate(newer.url, jest.fn())).resolves.toBe('content://cache/bitrate-update.apk')
    const [url, destination, options] = MockFile.downloadFileAsync.mock.calls[0]
    expect(url).toBe(newer.url)
    expect(destination).toMatchObject({ directory: 'file:///cache', name: 'bitrate-update.apk' })
    expect(options.idempotent).toBe(true)
  })

  it('reports whole percentages only once the size is known', async () => {
    const onProgress = jest.fn()
    await load().downloadUpdate(newer.url, onProgress)
    const report = MockFile.downloadFileAsync.mock.calls[0][2].onProgress
    report?.({ bytesWritten: 10, totalBytes: 0 })
    report?.({ bytesWritten: 1, totalBytes: 3 })
    report?.({ bytesWritten: 300, totalBytes: 400 })
    expect(onProgress.mock.calls).toEqual([[33], [75]])
  })
})

describe('installUpdate', () => {
  it('hands the package to the system installer with read access', async () => {
    await load().installUpdate('content://cache/bitrate-update.apk')
    expect(mockStartActivity).toHaveBeenCalledWith('android.intent.action.VIEW', {
      data: 'content://cache/bitrate-update.apk',
      type: 'application/vnd.android.package-archive',
      flags: 1,
    })
  })
})
