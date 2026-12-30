import { z } from 'zod'

/** Environment of the support service, validated once on start. */
export const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65_535).default(3011),
  /** Serves the operator API only; reachable by admin-api and nobody else (ADR-0092). */
  INTERNAL_PORT: z.coerce.number().int().min(1).max(65_535).default(3012),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  RABBITMQ_URL: z.url({ protocol: /^amqps?$/ }),
  /** Origin of the web player. */
  WEB_HOST: z.url().default('http://localhost:3001'),
  /** Wins over WEB_HOST, as in the API. */
  USER_WEB_HOST: z.url().optional(),
  /** Origin of web-artists, which shows the same chat. */
  ARTIST_WEB_HOST: z.url().default('http://localhost:3002'),
  /** Proxies in front of the service whose X-Forwarded-For is trusted. */
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  /** The same secret the API signs access tokens with (ADR-0085). */
  JWT_SECRET: z.string().min(10),
  /** The same lifetime the API gives access tokens; older tokens are refused. */
  JWT_ACCESS_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/, 'Expected a duration such as 5m')
    .default('5m'),
  /** The knowledge index (ADR-0075). Without it and both keys the chat hands off to operators. */
  QDRANT_URL: z.url().optional(),
  QDRANT_API_KEY: z.string().min(1).optional(),
  /** Key of the default embedding provider. */
  OPENAI_API_KEY: z.string().min(1).optional(),
  /** `provider:model`; changing it builds a new collection on the next start. */
  SUPPORT_EMBED_MODEL: z.string().min(3).default('openai:text-embedding-3-small'),
  /** Key of the default chat provider. */
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  /** `provider:model` of the assistant; Haiku keeps a turn near $0.0008. */
  SUPPORT_CHAT_MODEL: z.string().min(3).default('anthropic:claude-haiku-5-5'),
  /** Monthly model spend in US dollars; once reached, conversations go to an operator. */
  SUPPORT_MONTHLY_BUDGET_USD: z.coerce.number().min(0).default(10),
  /** Holds `help/` and `legal/`. The image has its own copy; in development, the docs site. */
  SUPPORT_KNOWLEDGE_DIR: z.string().min(1).default('../docs/docs'),
  /** Telegram bot of the assistant; the webhook answers 404 without both values. */
  TELEGRAM_BOT_TOKEN: z.string().min(20).optional(),
  /** Sent by Telegram in `X-Telegram-Bot-Api-Secret-Token`; set with `setWebhook`. */
  TELEGRAM_WEBHOOK_SECRET: z
    .string()
    .regex(/^[A-Za-z0-9_-]{16,256}$/)
    .optional(),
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
