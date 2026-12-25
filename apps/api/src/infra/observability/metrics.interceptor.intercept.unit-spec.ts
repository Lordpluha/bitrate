import { afterEach, describe, expect, it, jest } from '@jest/globals'
import type { CallHandler, ExecutionContext } from '@nestjs/common'
import { lastValueFrom, of, throwError } from 'rxjs'
import { MetricsInterceptor } from './metrics.interceptor'
import type { MetricsService } from './metrics.service'

type RecordSignature = MetricsService['record']

function httpContext(statusCode: number): ExecutionContext {
  const request = { method: 'POST', route: { path: '/api/v1/tracks/:id' } }
  const response = { statusCode }
  return {
    switchToHttp: () => ({ getRequest: () => request, getResponse: () => response }),
    getClass: () => undefined,
    getHandler: () => undefined,
  } as unknown as ExecutionContext
}

function setup() {
  const record = jest.fn<RecordSignature>()
  const interceptor = new MetricsInterceptor({ record } as unknown as MetricsService)
  jest.spyOn(performance, 'now').mockReturnValueOnce(100).mockReturnValueOnce(250)
  return { record, interceptor }
}

describe('MetricsInterceptor', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('records method, route template, status and elapsed time once the handler completes', async () => {
    const { record, interceptor } = setup()
    const next: CallHandler = { handle: () => of('body') }

    await expect(lastValueFrom(interceptor.intercept(httpContext(201), next))).resolves.toBe('body')

    expect(record).toHaveBeenCalledTimes(1)
    expect(record).toHaveBeenCalledWith('POST', '/api/v1/tracks/:id', 201, 150)
  })

  it('records a request whose handler fails', async () => {
    const { record, interceptor } = setup()
    const next: CallHandler = { handle: () => throwError(() => new Error('boom')) }

    await expect(lastValueFrom(interceptor.intercept(httpContext(500), next))).rejects.toThrow(
      'boom',
    )

    expect(record).toHaveBeenCalledWith('POST', '/api/v1/tracks/:id', 500, 150)
  })
})
