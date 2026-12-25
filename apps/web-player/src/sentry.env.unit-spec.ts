import { afterEach, describe, expect, it, vi } from 'vitest'

type SentryEnvVariables = {
  NEXT_PUBLIC_SENTRY_ENVIRONMENT?: string
  SENTRY_ENVIRONMENT?: string
  NODE_ENV?: string
}

/** Evaluates `sentry.env` afresh under exactly these variables. */
const loadSentryEnv = async (variables: SentryEnvVariables) => {
  vi.resetModules()
  vi.stubEnv(
    'NEXT_PUBLIC_SENTRY_ENVIRONMENT',
    variables.NEXT_PUBLIC_SENTRY_ENVIRONMENT,
  )
  vi.stubEnv('SENTRY_ENVIRONMENT', variables.SENTRY_ENVIRONMENT)
  vi.stubEnv('NODE_ENV', variables.NODE_ENV)
  return import('./sentry.env')
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('sentryEnvironment', () => {
  it('prefers the public deploy target over every other variable', async () => {
    const { sentryEnvironment } = await loadSentryEnv({
      NEXT_PUBLIC_SENTRY_ENVIRONMENT: 'preview',
      SENTRY_ENVIRONMENT: 'staging',
      NODE_ENV: 'test',
    })

    expect(sentryEnvironment).toBe('preview')
  })

  it('falls back to the server deploy target when the public one is empty', async () => {
    const { sentryEnvironment } = await loadSentryEnv({
      NEXT_PUBLIC_SENTRY_ENVIRONMENT: '',
      SENTRY_ENVIRONMENT: 'staging',
      NODE_ENV: 'test',
    })

    expect(sentryEnvironment).toBe('staging')
  })

  it('falls back to NODE_ENV when no deploy target is set', async () => {
    const { sentryEnvironment } = await loadSentryEnv({ NODE_ENV: 'test' })

    expect(sentryEnvironment).toBe('test')
  })

  it('reports to development when nothing is set at all', async () => {
    const { sentryEnvironment } = await loadSentryEnv({})

    expect(sentryEnvironment).toBe('development')
  })
})

describe('sentryTracesSampleRate', () => {
  it('samples a tenth of traces on the production target', async () => {
    const { sentryTracesSampleRate } = await loadSentryEnv({
      NEXT_PUBLIC_SENTRY_ENVIRONMENT: 'production',
    })

    expect(sentryTracesSampleRate).toBe(0.1)
  })

  it('samples every trace on any other target', async () => {
    const { sentryTracesSampleRate } = await loadSentryEnv({
      NEXT_PUBLIC_SENTRY_ENVIRONMENT: 'staging',
      NODE_ENV: 'production',
    })

    expect(sentryTracesSampleRate).toBe(1)
  })
})
