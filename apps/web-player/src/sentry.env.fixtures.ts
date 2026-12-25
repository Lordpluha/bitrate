import { vi } from 'vitest'

export const SENTRY_TEST_DSN = 'https://key@sentry.test/1'

/** Evaluates a Sentry runtime config afresh against a staging build. */
export const bootSentryConfig = async <Module>(load: () => Promise<Module>) => {
  vi.resetModules()
  vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', SENTRY_TEST_DSN)
  vi.stubEnv('NEXT_PUBLIC_SENTRY_ENVIRONMENT', 'staging')
  return load()
}
