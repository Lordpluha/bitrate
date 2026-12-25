import { afterEach, describe, expect, it, vi } from 'vitest'

const tunnel = { name: 'ServeTunnel' }

const sentry = vi.hoisted(() => ({
  init: vi.fn(),
  serveTunnelIntegration: vi.fn(),
}))

vi.mock('@sentry/tanstackstart-react', () => sentry)

type ServerOptions = {
  dsn?: string
  environment?: string
  release?: string
  tracesSampleRate?: number
  integrations?: unknown[]
}

type ServerEnv = Partial<
  Record<
    | 'SENTRY_ENVIRONMENT'
    | 'VITE_SENTRY_ENVIRONMENT'
    | 'NODE_ENV'
    | 'SENTRY_DSN'
    | 'VITE_SENTRY_DSN'
    | 'SENTRY_RELEASE',
    string
  >
>

/** Every variable starts empty, so the host's own environment cannot leak into a case. */
const loadInstrument = async (env: ServerEnv = {}): Promise<ServerOptions> => {
  const all: Required<ServerEnv> = {
    SENTRY_ENVIRONMENT: '',
    VITE_SENTRY_ENVIRONMENT: '',
    NODE_ENV: '',
    SENTRY_DSN: '',
    VITE_SENTRY_DSN: '',
    SENTRY_RELEASE: '',
    ...env,
  }
  for (const [name, value] of Object.entries(all)) vi.stubEnv(name, value)
  sentry.serveTunnelIntegration.mockReturnValue(tunnel)
  vi.resetModules()
  await import('./instrument.server')
  const [options] = sentry.init.mock.lastCall ?? []
  return options as ServerOptions
}

describe('instrument.server environment', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it('prefers the runtime SENTRY_ENVIRONMENT over every fallback', async () => {
    const options = await loadInstrument({
      SENTRY_ENVIRONMENT: 'staging',
      VITE_SENTRY_ENVIRONMENT: 'preview',
      NODE_ENV: 'test',
    })

    expect(options.environment).toBe('staging')
  })

  it('uses the runtime environment even without a build-time one', async () => {
    const options = await loadInstrument({
      SENTRY_ENVIRONMENT: 'staging',
      NODE_ENV: 'test',
    })

    expect(options.environment).toBe('staging')
  })

  it('falls back to the build-time environment', async () => {
    const options = await loadInstrument({
      VITE_SENTRY_ENVIRONMENT: 'preview',
      NODE_ENV: 'test',
    })

    expect(options.environment).toBe('preview')
  })

  it('falls back to NODE_ENV when no Sentry environment is set', async () => {
    const options = await loadInstrument({ NODE_ENV: 'test' })

    expect(options.environment).toBe('test')
  })

  it('reports as development when nothing is set', async () => {
    const options = await loadInstrument()

    expect(options.environment).toBe('development')
  })

  it('samples a tenth of traces in production', async () => {
    const options = await loadInstrument({ SENTRY_ENVIRONMENT: 'production' })

    expect(options.tracesSampleRate).toBe(0.1)
  })

  it('samples every trace outside production', async () => {
    const options = await loadInstrument({ SENTRY_ENVIRONMENT: 'staging' })

    expect(options.tracesSampleRate).toBe(1)
  })
})

describe('instrument.server DSN, release and tunnel', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it('prefers the runtime DSN over the build-time one', async () => {
    const options = await loadInstrument({
      SENTRY_DSN: 'https://runtime@sentry.example/1',
      VITE_SENTRY_DSN: 'https://build@sentry.example/1',
    })

    expect(options.dsn).toBe('https://runtime@sentry.example/1')
  })

  it('uses the runtime DSN when no build-time one exists', async () => {
    const options = await loadInstrument({
      SENTRY_DSN: 'https://runtime@sentry.example/1',
    })

    expect(options.dsn).toBe('https://runtime@sentry.example/1')
  })

  it('falls back to the build-time DSN', async () => {
    const options = await loadInstrument({
      VITE_SENTRY_DSN: 'https://build@sentry.example/1',
    })

    expect(options.dsn).toBe('https://build@sentry.example/1')
  })

  it('starts disabled, with no DSN and no release, when none is set', async () => {
    const options = await loadInstrument()

    expect(options.dsn).toBeUndefined()
    expect(options.release).toBeUndefined()
  })

  it('tags events with the release the source maps were uploaded under', async () => {
    const options = await loadInstrument({
      SENTRY_RELEASE: 'web-artists@1.2.3',
    })

    expect(options.release).toBe('web-artists@1.2.3')
  })

  it('serves the browser SDK tunnel endpoint', async () => {
    const options = await loadInstrument()

    expect(options.integrations).toEqual([tunnel])
  })
})
