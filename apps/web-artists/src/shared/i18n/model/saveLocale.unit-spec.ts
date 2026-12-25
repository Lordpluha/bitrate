import { afterEach, describe, expect, it, vi } from 'vitest'
import { LOCALE_COOKIE } from './locale'
import { saveLocale } from './saveLocale'

type SaveLocaleFn = {
  serverFnOptions: unknown
  validate: (locale: unknown) => unknown
  handle: (input: { data: string }) => void
}

const server = vi.hoisted(() => ({ setCookie: vi.fn() }))
vi.mock('@tanstack/react-start/server', () => server)

/** Keeps the options, validator and handler the server function was built from. */
vi.mock('@tanstack/react-start', () => ({
  createServerFn: (serverFnOptions: unknown) => ({
    validator: (validate: SaveLocaleFn['validate']) => ({
      handler: (handle: SaveLocaleFn['handle']) => ({
        serverFnOptions,
        validate,
        handle,
      }),
    }),
  }),
}))

const fn = saveLocale as unknown as SaveLocaleFn

afterEach(() => {
  vi.resetAllMocks()
})

describe('saveLocale', () => {
  it('is a POST server function, since it sets a cookie', () => {
    expect(fn.serverFnOptions).toEqual({ method: 'POST' })
  })

  it('accepts a supported locale as is', () => {
    expect(fn.validate('uk')).toBe('uk')
  })

  it('rejects an unsupported locale', () => {
    expect(() => fn.validate('de')).toThrow('Unsupported locale')
    expect(() => fn.validate(undefined)).toThrow('Unsupported locale')
  })

  it('remembers the locale in a site-wide cookie for a year', () => {
    fn.handle({ data: 'pl' })

    expect(server.setCookie).toHaveBeenCalledWith(LOCALE_COOKIE, 'pl', {
      maxAge: 31_536_000,
      path: '/',
      sameSite: 'lax',
    })
  })
})
