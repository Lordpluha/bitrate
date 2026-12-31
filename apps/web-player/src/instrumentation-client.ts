import * as Sentry from '@sentry/nextjs'
import {
  sentryDsn,
  sentryEnvironment,
  sentryTracesSampleRate,
} from './sentry.env'

Sentry.init({
  dsn: sentryDsn,
  environment: sentryEnvironment,
  tracesSampleRate: sentryTracesSampleRate,
  /**
   * Obscura is a headless scraper that presents itself as Chrome but implements only part of the
   * DOM, so the landing throws there and nowhere else. Its own scripts name themselves in the stack.
   */
  denyUrls: [/^<obscura:/],
  /** Record a tenth of sessions, and every session that produced an error. */
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
  integrations: [Sentry.replayIntegration()],
})

/** Turns an App Router navigation into a span. */
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
