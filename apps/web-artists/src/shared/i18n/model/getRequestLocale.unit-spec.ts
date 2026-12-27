import { afterEach, describe, expect, it, vi } from 'vitest'
import { getRequestLocale } from './getRequestLocale'
import { LOCALE_COOKIE } from './locale'

type LocaleResolver = () => string
type IsomorphicLocale = { server: LocaleResolver; client: LocaleResolver }

const server = vi.hoisted(() => ({
  getCookie: vi.fn<(name: string) => string | undefined>(),
  getRequestHeader: vi.fn<(name: string) => string | undefined>(),
}))
vi.mock('@tanstack/react-start/server', () => server)

/** Keeps both sides of the isomorphic function so each can be called directly. */
vi.mock('@tanstack/react-start', () => ({
  createIsomorphicFn: () => ({
    server: (serverFn: LocaleResolver) => ({
      client: (clientFn: LocaleResolver) => ({
        server: serverFn,
        client: clientFn,
      }),
    }),
  }),
}))

const sides = getRequestLocale as unknown as IsomorphicLocale

afterEach(() => {
  vi.resetAllMocks()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('getRequestLocale on the server', () => {
  it('uses the saved locale cookie', () => {
    server.getCookie.mockImplementation((name) =>
      name === LOCALE_COOKIE ? 'uk' : undefined,
    )

    expect(sides.server()).toBe('uk')
  })

  it('falls back to the Accept-Language header without a cookie', () => {
    server.getRequestHeader.mockImplementation((name) =>
      name === 'accept-language' ? 'pl-PL,pl;q=0.9' : undefined,
    )

    expect(sides.server()).toBe('pl')
  })
})

describe('getRequestLocale in the browser', () => {
  it('uses the saved locale cookie', () => {
    vi.spyOn(document, 'cookie', 'get').mockReturnValue(
      `theme=dark; ${LOCALE_COOKIE}=pl`,
    )

    expect(sides.client()).toBe('pl')
  })

  it('falls back to the browser languages without a cookie', () => {
    vi.stubGlobal('navigator', { languages: ['de-DE', 'uk'] })

    expect(sides.client()).toBe('uk')
  })
})
