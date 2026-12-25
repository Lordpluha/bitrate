import { afterEach, describe, expect, it, vi } from 'vitest'
import { bootSentryConfig, SENTRY_TEST_DSN } from './sentry.env.fixtures'

const sentry = vi.hoisted(() => ({ init: vi.fn() }))

vi.mock('@sentry/nextjs', () => sentry)

afterEach(() => {
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

describe('edge Sentry config', () => {
  it('reports to the build target with its trace sampling', async () => {
    await bootSentryConfig(() => import('./sentry.edge.config'))

    expect(sentry.init).toHaveBeenCalledOnce()
    expect(sentry.init).toHaveBeenCalledWith({
      dsn: SENTRY_TEST_DSN,
      environment: 'staging',
      tracesSampleRate: 1,
    })
  })
})
