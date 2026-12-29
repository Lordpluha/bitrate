import { describe, expect, it } from '@jest/globals'
import { ConfigService } from '@nestjs/config'
import { bullRootAsyncOptions } from './bull-root.options'

type RedisEnv = Partial<Record<string, string | number>>

/** A ConfigService stub whose `getOrThrow` throws for a missing key, as the real one does. */
function configWith(env: RedisEnv): ConfigService {
  return {
    get: (key: string) => env[key],
    getOrThrow: (key: string) => {
      const value = env[key]
      if (value === undefined) throw new Error(`missing ${key}`)
      return value
    },
  } as unknown as ConfigService
}

function buildOptions(env: RedisEnv): unknown {
  const { useFactory } = bullRootAsyncOptions
  if (!useFactory) throw new Error('useFactory is not defined')
  return useFactory(configWith(env))
}

describe('bullRootAsyncOptions', () => {
  it('injects the ConfigService', () => {
    expect(bullRootAsyncOptions.inject).toEqual([ConfigService])
  })

  it('connects to the configured Redis', () => {
    expect(
      buildOptions({ REDIS_HOST: 'redis', REDIS_PORT: 6380, REDIS_PASSWORD: 'secret' }),
    ).toEqual({
      connection: { host: 'redis', port: 6380, password: 'secret' },
    })
  })

  it('leaves the password unset when none is configured', () => {
    expect(buildOptions({ REDIS_HOST: 'redis', REDIS_PORT: 6379 })).toEqual({
      connection: { host: 'redis', port: 6379, password: undefined },
    })
  })

  it('fails without a Redis host', () => {
    expect(() => buildOptions({ REDIS_PORT: 6379 })).toThrow('REDIS_HOST')
  })
})
