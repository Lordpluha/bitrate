import * as Sentry from '@sentry/nestjs'

// Loaded with `node --import` before the app: an ES module cannot be patched once it is imported.
const environment = process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV ?? 'development'

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment,
  release: process.env.SENTRY_RELEASE,
  tracesSampleRate: environment === 'production' ? 0.1 : 1,
})
