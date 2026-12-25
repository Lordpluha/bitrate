import { detectDeviceLocale } from '@/lib/i18n/locales'
import { pl } from '@/lib/i18n/messages/pl'
import { uk } from '@/lib/i18n/messages/uk'

import { useI18n } from './use-i18n'

let mockLocalePreference = 'system'

jest.mock('@/lib/preferences/preferences-store', () => ({
  usePreferencesStore: (select: (state: { locale: string }) => unknown) => select({ locale: mockLocalePreference }),
}))
jest.mock('@/lib/i18n/locales', () => ({
  ...jest.requireActual<typeof import('@/lib/i18n/locales')>('@/lib/i18n/locales'),
  detectDeviceLocale: jest.fn(),
}))

const deviceLocale = jest.mocked(detectDeviceLocale)

describe('useI18n', () => {
  beforeEach(() => {
    deviceLocale.mockReturnValue('uk')
  })

  afterEach(() => {
    deviceLocale.mockReset()
  })

  it('follows the device language when the preference is system', () => {
    mockLocalePreference = 'system'

    const { locale, t } = useI18n()

    expect(locale).toBe('uk')
    expect(t('nav.search')).toBe(uk['nav.search'])
  })

  it('uses the chosen language over the device one', () => {
    mockLocalePreference = 'pl'

    const { locale, t } = useI18n()

    expect(locale).toBe('pl')
    expect(t('nav.search')).toBe(pl['nav.search'])
    expect(deviceLocale).not.toHaveBeenCalled()
  })
})
