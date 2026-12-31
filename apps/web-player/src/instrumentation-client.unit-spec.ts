import { afterEach, describe, expect, it, vi } from 'vitest'
import { bootSentryConfig, SENTRY_TEST_DSN } from './sentry.env.fixtures'

const replay = { name: 'Replay' }

const sentry = vi.hoisted(() => ({
  init: vi.fn(),
  replayIntegration: vi.fn(),
  captureRouterTransitionStart: vi.fn(),
}))

vi.mock('@sentry/nextjs', () => sentry)

afterEach(() => {
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

describe('browser Sentry config', () => {
  it('reports to the build target and records sessions for replay', async () => {
    sentry.replayIntegration.mockReturnValue(replay)

    await bootSentryConfig(() => import('./instrumentation-client'))

    expect(sentry.init).toHaveBeenCalledOnce()
    expect(sentry.init).toHaveBeenCalledWith({
      dsn: SENTRY_TEST_DSN,
      environment: 'staging',
      tracesSampleRate: 1,
      denyUrls: [/^<obscura:/],
      replaysSessionSampleRate: 0.1,
      replaysOnErrorSampleRate: 1,
      integrations: [replay],
    })
  })

  it('turns router transitions into Sentry spans', async () => {
    const { onRouterTransitionStart } = await bootSentryConfig(
      () => import('./instrumentation-client'),
    )

    expect(onRouterTransitionStart).toBe(sentry.captureRouterTransitionStart)
  })
})
