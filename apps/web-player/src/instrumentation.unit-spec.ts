import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@sentry/nextjs', () => ({ captureRequestError: vi.fn() }))

/** Boots `register` under a runtime and reports which Sentry configs it loaded. */
const registerOn = async (runtime: string | undefined) => {
  vi.resetModules()
  vi.stubEnv('NEXT_RUNTIME', runtime)
  const server = vi.fn()
  const edge = vi.fn()
  vi.doMock('./sentry.server.config', () => {
    server()
    return {}
  })
  vi.doMock('./sentry.edge.config', () => {
    edge()
    return {}
  })

  const { register } = await import('./instrumentation')
  await register()

  return { server, edge }
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.doUnmock('./sentry.server.config')
  vi.doUnmock('./sentry.edge.config')
})

describe('register', () => {
  it('loads only the server config on the Node.js runtime', async () => {
    const { server, edge } = await registerOn('nodejs')

    expect(server).toHaveBeenCalledOnce()
    expect(edge).not.toHaveBeenCalled()
  })

  it('loads only the edge config on the edge runtime', async () => {
    const { server, edge } = await registerOn('edge')

    expect(edge).toHaveBeenCalledOnce()
    expect(server).not.toHaveBeenCalled()
  })

  it('loads no config outside a Next.js runtime', async () => {
    const { server, edge } = await registerOn(undefined)

    expect(server).not.toHaveBeenCalled()
    expect(edge).not.toHaveBeenCalled()
  })
})
