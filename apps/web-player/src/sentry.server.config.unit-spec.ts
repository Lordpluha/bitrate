import { afterEach, describe, expect, it, vi } from 'vitest'
import { bootSentryConfig, SENTRY_TEST_DSN } from './sentry.env.fixtures'

const sentry = vi.hoisted(() => ({ init: vi.fn() }))

vi.mock('@sentry/nextjs', () => sentry)

afterEach(() => {
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

describe('server Sentry config', () => {
  it('reports to the build target with local variables on stack frames', async () => {
    await bootSentryConfig(() => import('./sentry.server.config'))

    expect(sentry.init).toHaveBeenCalledOnce()
    expect(sentry.init).toHaveBeenCalledWith({
      dsn: SENTRY_TEST_DSN,
      environment: 'staging',
      tracesSampleRate: 1,
      includeLocalVariables: true,
    })
  })
})
