import { useUpdateText } from './use-update-text'

type Status =
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'check-failed'
  | 'available'
  | 'downloading'
  | 'download-failed'
  | 'ready'
  | 'installing'
  | 'install-failed'

type FakeUpdateState = { status: Status; progress: number | null }
type Values = Record<string, string | number>

let mockUpdate: FakeUpdateState

jest.mock('@/hooks/use-i18n', () => ({
  useI18n: () => ({
    locale: 'en',
    t: (key: string, values?: Values) => (values ? `${key} ${JSON.stringify(values)}` : key),
  }),
}))
jest.mock('@/lib/updates/update-store', () => ({
  useUpdateStore: <T>(select: (state: FakeUpdateState) => T): T => select(mockUpdate),
}))

function textFor(status: Status, progress: number | null = null): string | null {
  mockUpdate = { status, progress }
  return useUpdateText()
}

describe('useUpdateText', () => {
  it('says nothing while idle', () => {
    expect(textFor('idle')).toBeNull()
  })

  it.each([
    ['checking', 'updates.checking'],
    ['up-to-date', 'updates.upToDate'],
    ['check-failed', 'updates.checkFailed'],
    ['available', 'updates.available'],
    ['download-failed', 'updates.downloadFailed'],
    ['ready', 'updates.ready'],
    ['installing', 'updates.installing'],
    ['install-failed', 'updates.installFailed'],
  ] satisfies [Status, string][])('describes %s', (status, key) => {
    expect(textFor(status)).toBe(key)
  })

  it('describes a download of unknown size without a percent', () => {
    expect(textFor('downloading')).toBe('updates.downloading')
  })

  it('shows the downloaded percent once it is known', () => {
    expect(textFor('downloading', 42)).toBe('updates.downloadingPercent {"percent":42}')
  })

  it('shows zero percent rather than an unknown size', () => {
    expect(textFor('downloading', 0)).toBe('updates.downloadingPercent {"percent":0}')
  })
})
