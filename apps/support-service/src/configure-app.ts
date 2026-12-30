import { VersioningType } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { NestExpressApplication } from '@nestjs/platform-express'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import type { Env } from './config/env.schema.js'
import { internalRoutes } from './internal/internal-routes.middleware.js'

/** The HTTP side of the service, as the API sets it up: same prefix, versioning and origins. */
export function configureApp(app: NestExpressApplication) {
  const config = app.get<ConfigService<Env, true>>(ConfigService)
  const playerOrigin =
    config.get('USER_WEB_HOST', { infer: true }) ?? config.get('WEB_HOST', { infer: true })

  app.set('trust proxy', config.get('TRUST_PROXY_HOPS', { infer: true }) || false)
  app.use(internalRoutes(config.get('INTERNAL_PORT', { infer: true })))
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }))
  app.use(cookieParser())
  app.enableCors({
    origin: [
      playerOrigin,
      config.get('ARTIST_WEB_HOST', { infer: true }),
      /^http:\/\/localhost(:\d+)?$/,
    ],
    credentials: true,
    exposedHeaders: ['Retry-After'],
  })
  app.setGlobalPrefix('api', {
    exclude: ['health/live', 'health/ready', 'metrics', 'internal/*path'],
  })
  app.enableVersioning({ type: VersioningType.URI })
  app.enableShutdownHooks()
}
