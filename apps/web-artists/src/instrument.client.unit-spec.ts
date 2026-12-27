import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const sentry = vi.hoisted(() => ({
  init: vi.fn(),
  addIntegration: vi.fn(),
  replayIntegration: vi.fn(),
}))

vi.mock('@sentry/tanstackstart-react', () => sentry)

type ClientOptions = {
  dsn?: string
  environment?: string
  tunnel?: boolean
  tracesSampleRate?: number
  replaysSessionSampleRate?: number
  replaysOnErrorSampleRate?: number
}

const loadInstrument = async (): Promise<ClientOptions> => {
  vi.resetModules()
  await import('./instrument.client')
  const [options] = sentry.init.mock.lastCall ?? []
  return options as ClientOptions
}

describe('instrument.client', () => {
  beforeEach(() => {
    sentry.replayIntegration.mockReturnValue({ name: 'Replay' })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.doUnmock('./replay.client')
    vi.clearAllMocks()
  })

  it('reports into the explicitly configured environment over the Vite mode', async () => {
    vi.stubEnv('VITE_SENTRY_ENVIRONMENT', 'staging')
    vi.stubEnv('MODE', 'test')

    const options = await loadInstrument()

    expect(options.environment).toBe('staging')
  })

  it('falls back to the Vite mode when no environment is configured', async () => {
    vi.stubEnv('VITE_SENTRY_ENVIRONMENT', '')
    vi.stubEnv('MODE', 'preview')

    const options = await loadInstrument()

    expect(options.environment).toBe('preview')
  })

  it('samples a tenth of traces in production', async () => {
    vi.stubEnv('VITE_SENTRY_ENVIRONMENT', 'production')

    const options = await loadInstrument()

    expect(options.tracesSampleRate).toBe(0.1)
  })

  it('samples every trace outside production', async () => {
    vi.stubEnv('VITE_SENTRY_ENVIRONMENT', 'staging')

    const options = await loadInstrument()

    expect(options.tracesSampleRate).toBe(1)
  })

  it('sends events through the same-origin tunnel with the build-time DSN', async () => {
    vi.stubEnv('VITE_SENTRY_DSN', 'https://key@sentry.example/1')

    const options = await loadInstrument()

    expect(options).toMatchObject({
      dsn: 'https://key@sentry.example/1',
      tunnel: true,
      replaysSessionSampleRate: 0.1,
      replaysOnErrorSampleRate: 1,
    })
  })

  it('adds Session Replay once its chunk has loaded', async () => {
    const replay = { name: 'Replay' }
    sentry.replayIntegration.mockReturnValue(replay)

    await loadInstrument()

    await vi.waitFor(() => {
      expect(sentry.addIntegration).toHaveBeenCalledWith(replay)
    })
  })

  it('starts without a recording when the replay chunk fails to load', async () => {
    vi.doMock('./replay.client', () => {
      throw new Error('chunk blocked')
    })

    await expect(loadInstrument()).resolves.toBeDefined()
    await vi.dynamicImportSettled()

    expect(sentry.addIntegration).not.toHaveBeenCalled()
  })
})
