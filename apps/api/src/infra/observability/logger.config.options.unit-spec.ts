import type { IncomingMessage } from 'node:http'
import { afterEach, describe, expect, it, jest } from '@jest/globals'
import type { Params } from 'nestjs-pino'
import type { Options } from 'pino-http'
import { loggerOptions, serializeRequest } from './logger.config'

const ORIGINAL_NODE_ENV = process.env.NODE_ENV

function httpOptions(params: Params): Options {
  const pinoHttp = params.pinoHttp
  if (!pinoHttp || Array.isArray(pinoHttp) || 'write' in pinoHttp) {
    throw new Error('pinoHttp is not a plain options object')
  }
  return pinoHttp
}

async function loadOptionsWithNodeEnv(nodeEnv: string): Promise<Options> {
  process.env.NODE_ENV = nodeEnv
  let params: Params | undefined
  await jest.isolateModulesAsync(async () => {
    params = (await import('./logger.config')).loggerOptions
  })
  if (!params) throw new Error('logger.config did not load')
  return httpOptions(params)
}

function shouldSkipAutoLog(url: string): boolean {
  const autoLogging = httpOptions(loggerOptions).autoLogging
  if (typeof autoLogging !== 'object' || !autoLogging.ignore) {
    throw new Error('autoLogging has no ignore predicate')
  }
  return autoLogging.ignore({ url } as unknown as IncomingMessage)
}

describe('loggerOptions', () => {
  afterEach(() => {
    process.env.NODE_ENV = ORIGINAL_NODE_ENV
  })

  it('keeps credentials and the support guest token out of logged headers', () => {
    expect(httpOptions(loggerOptions).redact).toEqual([
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      'req.headers["x-support-token"]',
    ])
  })

  it('serializes requests through the playback-token redaction', () => {
    expect(httpOptions(loggerOptions).serializers?.req).toBe(serializeRequest)
  })

  it('does not auto-log the Prometheus scrape route', () => {
    expect(shouldSkipAutoLog('/api/v1/metrics')).toBe(true)
  })

  it('auto-logs every other route', () => {
    expect(shouldSkipAutoLog('/api/v1/tracks')).toBe(false)
  })

  it('logs at info level in production', async () => {
    expect((await loadOptionsWithNodeEnv('production')).level).toBe('info')
  })

  it('logs at debug level outside production', async () => {
    expect((await loadOptionsWithNodeEnv('development')).level).toBe('debug')
  })
})
