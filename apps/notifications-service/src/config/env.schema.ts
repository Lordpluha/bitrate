import { z } from 'zod'

/** Environment of the notifications service, validated once on start. */
export const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65_535).default(3010),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  RABBITMQ_URL: z.url({ protocol: /^amqps?$/ }),
  /** Origin of the web player, the only one allowed to call the service from a browser. */
  WEB_HOST: z.url().default('http://localhost:3001'),
  /** Wins over WEB_HOST, as in the API. */
  USER_WEB_HOST: z.url().optional(),
  /** Proxies in front of the service whose X-Forwarded-For is trusted. */
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  /** The same secret the API signs access tokens with (ADR-0085). */
  JWT_SECRET: z.string().min(10),
  /** The same lifetime the API gives access tokens; older tokens are refused. */
  JWT_ACCESS_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/, 'Expected a duration such as 5m')
    .default('5m'),
  /** Bearer token of `/metrics`; unset switches the route off. */
  METRICS_TOKEN: z.string().min(32).optional(),
  NODE_ENV: z.string().optional(),
  SENTRY_DSN: z.url().optional(),
  SENTRY_ENVIRONMENT: z.string().optional(),
  SENTRY_RELEASE: z.string().optional(),
})

export type Env = z.infer<typeof envSchema>

/** The schema's variables as `process.env` holds them: always strings, even for coerced ones. */
type EnvVariables = {
  [Name in keyof Env]: undefined extends Env[Name] ? string | undefined : string
}

declare global {
  // biome-ignore lint/style/noNamespace: @types/node declares ProcessEnv in this namespace, so extending it needs one.
  namespace NodeJS {
    interface ProcessEnv extends EnvVariables {}
  }
}
