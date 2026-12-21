import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { HttpException, HttpStatus } from '@nestjs/common'
import { mockDeep } from 'jest-mock-extended'
import type { I18nService } from 'nestjs-i18n'
import { ZodValidationException } from 'nestjs-zod'
import { HttpExceptionFilter } from './http-exception.filter'

type Body = Record<string, unknown>
type TranslateOptions = { lang?: string; args?: Record<string, unknown> }

/** Marks every translated text as `t:<key>` so a test sees whether a message went through i18n. */
const makeI18n = () => {
  const i18n = mockDeep<I18nService>()
  i18n.translate.mockImplementation((key) => `t:${String(key)}`)
  return i18n
}

const INTERNAL = 't:errors.generic.internal_server_error'

describe('HttpExceptionFilter response bodies', () => {
  let i18n: ReturnType<typeof makeI18n>
  let status: jest.Mock

  beforeEach(() => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined)
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(console, 'log').mockImplementation(() => undefined)
    i18n = makeI18n()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  const run = (exception: unknown): Body => {
    const json = jest.fn()
    status = jest.fn().mockReturnValue({ json })
    const request = { method: 'GET', url: '/r', headers: {}, query: {} }
    const host = {
      switchToHttp: () => ({ getResponse: () => ({ status }), getRequest: () => request }),
    }
    new HttpExceptionFilter(i18n).catch(exception, host as never)
    return json.mock.calls[0]?.[0] as Body
  }

  /** The interpolation args the filter passed when translating `key`. */
  const argsFor = (key: string) =>
    (i18n.translate.mock.calls.find(([k]) => k === key)?.[1] as TranslateOptions | undefined)?.args

  it('only treats a message as a key when the namespace starts it', () => {
    const body = run(new HttpException('see errors.track.not_found', HttpStatus.BAD_REQUEST))

    expect(body.message).toBe('see errors.track.not_found')
    expect(body).not.toHaveProperty('code')
  })

  it('gives a keyed string response its key as code, and a literal none', () => {
    const keyed = run(new HttpException('errors.auth.user_not_found', HttpStatus.BAD_REQUEST))
    expect(keyed).toMatchObject({ code: 'errors.auth.user_not_found' })
    expect(keyed.message).toBe('t:errors.auth.user_not_found')

    const literal = run(new HttpException('Plain words', HttpStatus.BAD_REQUEST))
    expect(literal).not.toHaveProperty('code')
    expect(literal.message).toBe('Plain words')
  })

  it('passes an args object through to the translation', () => {
    run(new HttpException({ message: 'errors.track.not_found', args: { id: 'x' } }, 404))

    expect(argsFor('errors.track.not_found')).toEqual({ id: 'x' })
  })

  it.each([null, 'x'])('ignores args that are not an object (%p)', (args) => {
    run(new HttpException({ message: 'errors.track.not_found', args }, 404))

    expect(i18n.translate.mock.calls.some(([k]) => k === 'errors.track.not_found')).toBe(true)
    expect(argsFor('errors.track.not_found')).toBeUndefined()
  })

  it('keeps the generic message when the response message is neither a string nor an array', () => {
    expect(run(new HttpException({ message: 42 }, HttpStatus.BAD_REQUEST)).message).toBe(INTERNAL)
  })

  it('answers an exception without a response body with its status label', () => {
    const body = run(new HttpException(undefined as unknown as string, HttpStatus.BAD_REQUEST))

    expect(body).toMatchObject({ statusCode: 400, error: 'Bad Request', message: INTERNAL })
  })

  it('drops non-string entries of a message array', () => {
    const body = run(new HttpException({ message: ['first', 5, 'second'] }, 400))

    expect(body.message).toBe('first, second')
  })

  it('labels the status itself when the error field is not a string', () => {
    const body = run(new HttpException({ message: 'x', error: 5 }, HttpStatus.BAD_REQUEST))

    expect(body.error).toBe('Bad Request')
  })

  it('answers a thrown non-Error value with a generic 500', () => {
    const body = run('boom')

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR)
    expect(body).toMatchObject({ statusCode: 500, message: INTERNAL })
  })

  it('maps a plain Error with the message "Not Found" to 404', () => {
    expect(run(new Error('Not Found'))).toMatchObject({
      statusCode: 404,
      error: 'Not Found',
      message: 't:errors.generic.resource_not_found',
    })
  })

  it('maps a NotFoundError to 404 whatever its message', () => {
    class NotFoundError extends Error {}

    expect(run(new NotFoundError('gone'))).toMatchObject({ statusCode: 404, error: 'Not Found' })
  })
})

describe('HttpExceptionFilter zod payload shapes', () => {
  const run = (zodError: unknown): Body => {
    const json = jest.fn()
    const request = { method: 'POST', url: '/z', headers: {}, query: {} }
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status: jest.fn().mockReturnValue({ json }) }),
        getRequest: () => request,
      }),
    }
    new HttpExceptionFilter(makeI18n()).catch(new ZodValidationException(zodError), host as never)
    return json.mock.calls[0]?.[0] as Body
  }

  it('keeps only issue-shaped entries and defaults a missing path to empty', () => {
    const callable = Object.assign(() => undefined, { code: 'custom', message: 'from a function' })
    const issues = [
      null,
      'a string',
      callable,
      { code: 5, message: 'numeric code' },
      { code: 'custom', message: 7 },
      { code: 'custom', message: 'Hand written' },
    ]

    expect(run({ issues }).errors).toEqual([{ path: '', message: 'Hand written' }])
  })

  it.each([
    ['an object without issues', {}],
    ['null', null],
    ['a string', 'not an error'],
  ])('answers %s with an empty errors list', (_name, zodError) => {
    expect(run(zodError)).toMatchObject({ statusCode: 400, errors: [] })
  })
})
