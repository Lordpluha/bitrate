import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { configureCmafEngine } = vi.hoisted(() => ({
  configureCmafEngine: vi.fn(),
}))

vi.mock('@bitrate/player/engine', () => ({ configureCmafEngine }))
vi.mock('@/entities/Player/api/client', () => ({
  fetchRenditionRange: vi.fn(),
  getRenditionUrl: vi.fn(),
  requestTrackLicense: vi.fn(),
}))

const resolveManifest = vi.fn()

/** A fresh module, so the once-per-app engine configuration starts unconfigured. */
const loadTransport = async () => {
  vi.resetModules()
  const { createStreamingTransport } = await import('./streamingTransport')
  return createStreamingTransport
}

describe('createStreamingTransport', () => {
  beforeEach(() => {
    configureCmafEngine.mockReset()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('configures the engine with local storage and no debug outside development', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    const createStreamingTransport = await loadTransport()

    const transport = createStreamingTransport({ resolveManifest })

    expect(transport.resolveManifest).toBe(resolveManifest)
    expect(configureCmafEngine).toHaveBeenCalledTimes(1)
    expect(configureCmafEngine).toHaveBeenCalledWith({
      debugByDefault: false,
      storage: localStorage,
    })
  })

  it('configures the engine only once across transports', async () => {
    const createStreamingTransport = await loadTransport()

    createStreamingTransport({ resolveManifest })
    createStreamingTransport({ resolveManifest })

    expect(configureCmafEngine).toHaveBeenCalledTimes(1)
  })

  it('turns engine debug on by default in development', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const createStreamingTransport = await loadTransport()

    createStreamingTransport({ resolveManifest })

    expect(configureCmafEngine).toHaveBeenCalledWith(
      expect.objectContaining({ debugByDefault: true }),
    )
  })

  it('gives the engine no storage where localStorage does not exist', async () => {
    vi.stubGlobal('localStorage', undefined)
    const createStreamingTransport = await loadTransport()

    createStreamingTransport({ resolveManifest })

    expect(configureCmafEngine).toHaveBeenCalledWith(
      expect.objectContaining({ storage: null }),
    )
  })
})
