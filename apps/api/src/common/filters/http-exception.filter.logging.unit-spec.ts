import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { HttpException, HttpStatus, NotFoundException } from '@nestjs/common'
import { mockDeep } from 'jest-mock-extended'
import type { I18nService } from 'nestjs-i18n'
import { HttpExceptionFilter } from './http-exception.filter'

/** Gives `error` the constructor name serve-static's `NotFoundError` carries. */
const asNotFoundError = <T extends Error>(error: T): T => {
  Object.defineProperty(error, 'constructor', { value: { name: 'NotFoundError' } })
  return error
}

const run = (exception: unknown) => {
  const i18n = mockDeep<I18nService>()
  i18n.translate.mockImplementation((key) => String(key))
  const json = jest.fn()
  const request = { method: 'GET', url: '/x', headers: {}, query: {} }
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status: jest.fn().mockReturnValue({ json }) }),
      getRequest: () => request,
    }),
  }
  new HttpExceptionFilter(i18n).catch(exception, host as never)
}

describe('HttpExceptionFilter logging', () => {
  const originalEnv = process.env.NODE_ENV
  let log: jest.Mock
  let warn: jest.Mock
  let error: jest.Mock

  beforeEach(() => {
    process.env.NODE_ENV = 'test'
    log = jest.fn()
    warn = jest.fn()
    error = jest.fn()
    jest.spyOn(console, 'log').mockImplementation(log)
    jest.spyOn(console, 'warn').mockImplementation(warn)
    jest.spyOn(console, 'error').mockImplementation(error)
  })

  afterEach(() => {
    process.env.NODE_ENV = originalEnv
    jest.restoreAllMocks()
  })

  it('logs nothing in production', () => {
    process.env.NODE_ENV = 'production'

    run(new Error('boom'))
    run(new HttpException('Bad', HttpStatus.BAD_REQUEST))

    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
    expect(log).not.toHaveBeenCalled()
  })

  it('logs a static-file NotFoundError as a one-line 404', () => {
    run(asNotFoundError(new Error('gone')))

    expect(log).toHaveBeenCalledWith('[404] GET /x')
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
  })

  it('warns about an ordinary 404 exception instead of the static-file line', () => {
    run(new NotFoundException('errors.track.not_found'))

    expect(warn).toHaveBeenCalledTimes(1)
    expect(log).not.toHaveBeenCalled()
  })

  it('warns about a non-404 exception even when it is named NotFoundError', () => {
    run(asNotFoundError(new HttpException('Bad', HttpStatus.BAD_REQUEST)))

    expect(warn).toHaveBeenCalledWith('[400] GET /x - Bad')
    expect(log).not.toHaveBeenCalled()
  })

  it('logs a 500 with its request details', () => {
    run(new Error('boom'))

    expect(error).toHaveBeenCalledWith(
      'Exception caught:',
      expect.objectContaining({ path: '/x', method: 'GET', exception: 'boom' }),
    )
    expect(warn).not.toHaveBeenCalled()
    expect(log).not.toHaveBeenCalled()
  })

  it('logs a 5xx above 500 as a server error', () => {
    run(new HttpException('Down', HttpStatus.SERVICE_UNAVAILABLE))

    expect(error).toHaveBeenCalledTimes(1)
    expect(warn).not.toHaveBeenCalled()
  })

  it('warns about a 4xx without a stack trace', () => {
    run(new HttpException('Bad', HttpStatus.BAD_REQUEST))

    expect(warn).toHaveBeenCalledWith('[400] GET /x - Bad')
    expect(error).not.toHaveBeenCalled()
  })
})
