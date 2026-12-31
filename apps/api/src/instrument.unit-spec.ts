import { afterEach, describe, expect, it, jest } from '@jest/globals'

/** The options `instrument.ts` hands to `Sentry.init`. */
type SentryInitOptions = {
  dsn?: string
  environment?: string
  release?: string
  integrations?: unknown[]
  tracesSampleRate?: number
  profileSessionSampleRate?: number
  profileLifecycle?: string
}

const ENV_KEYS = ['SENTRY_ENVIRONMENT', 'NODE_ENV', 'SENTRY_RELEASE', 'SENTRY_DSN'] as const
type EnvKey = (typeof ENV_KEYS)[number]

const PROFILING_INTEGRATION = { name: 'ProfilingIntegration' }
const savedEnv = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]))

/** Loads `instrument.ts` afresh under the given environment and returns what it passed to Sentry. */
async function initOptions(env: Partial<Record<EnvKey, string>>): Promise<SentryInitOptions> {
  for (const key of ENV_KEYS) {
    const value = env[key]
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  const init = jest.fn<(options: SentryInitOptions) => void>()
  await jest.isolateModulesAsync(async () => {
    jest.doMock('@sentry/nestjs', () => ({ init }))
    jest.doMock('@sentry/profiling-node', () => ({
      nodeProfilingIntegration: () => PROFILING_INTEGRATION,
    }))
    await import('./instrument')
  })
  expect(init).toHaveBeenCalledTimes(1)
  const [options] = init.mock.calls[0] ?? []
  if (!options) throw new Error('Sentry.init was called without options')
  return options
}

afterEach(() => {
  jest.dontMock('@sentry/nestjs')
  jest.dontMock('@sentry/profiling-node')
  for (const key of ENV_KEYS) {
    const value = savedEnv[key]
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
})

describe('instrument (Sentry init)', () => {
  it('prefers SENTRY_ENVIRONMENT over NODE_ENV', async () => {
    const options = await initOptions({ SENTRY_ENVIRONMENT: 'staging', NODE_ENV: 'production' })

    expect(options.environment).toBe('staging')
  })

  it('falls back to NODE_ENV when SENTRY_ENVIRONMENT is unset', async () => {
    const options = await initOptions({ NODE_ENV: 'test' })

    expect(options.environment).toBe('test')
  })

  it('falls back to development when neither variable is set', async () => {
    const options = await initOptions({})

    expect(options.environment).toBe('development')
  })

  it('passes the DSN, release and profiling integration through', async () => {
    const options = await initOptions({
      SENTRY_DSN: 'https://key@sentry.invalid/1',
      SENTRY_RELEASE: 'bitrate-api@1.2.3',
    })

    expect(options.dsn).toBe('https://key@sentry.invalid/1')
    expect(options.release).toBe('bitrate-api@1.2.3')
    expect(options.integrations).toEqual([PROFILING_INTEGRATION])
    expect(options.profileLifecycle).toBe('trace')
  })

  it('leaves the release undefined when SENTRY_RELEASE is empty', async () => {
    const options = await initOptions({ SENTRY_RELEASE: '' })

    expect(options.release).toBeUndefined()
  })

  it('samples a tenth of traces and profiles in production', async () => {
    const options = await initOptions({ SENTRY_ENVIRONMENT: 'production' })

    expect(options.environment).toBe('production')
    expect(options.tracesSampleRate).toBe(0.1)
    expect(options.profileSessionSampleRate).toBe(0.1)
  })

  it('samples everything outside production, even when NODE_ENV is production', async () => {
    const options = await initOptions({ SENTRY_ENVIRONMENT: 'staging', NODE_ENV: 'production' })

    expect(options.tracesSampleRate).toBe(1)
    expect(options.profileSessionSampleRate).toBe(1)
  })
})
