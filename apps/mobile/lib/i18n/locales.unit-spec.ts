import { detectDeviceLocale } from './locales'

function reportDeviceLocale(locale: string): void {
  const formatter = new Intl.DateTimeFormat()
  const options = formatter.resolvedOptions()
  jest.spyOn(formatter, 'resolvedOptions').mockReturnValue({ ...options, locale })
  jest.spyOn(Intl, 'DateTimeFormat').mockReturnValue(formatter)
}

describe('detectDeviceLocale', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it.each([
    ['uk-UA', 'uk'],
    ['pl-PL', 'pl'],
    ['de-DE', 'en'],
  ])('maps the device locale %s to %s', (deviceLocale, expected) => {
    reportDeviceLocale(deviceLocale)
    expect(detectDeviceLocale()).toBe(expected)
  })
})
