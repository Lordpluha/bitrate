import { describe, expect, it, vi } from 'vitest'

type CsrfFilter = (ctx: { handlerType: string }) => boolean
type StartOptions = {
  requestMiddleware: readonly unknown[]
  functionMiddleware: readonly unknown[]
}

const start = vi.hoisted(() => ({
  csrfMiddleware: { name: 'csrf' },
  sentryRequest: { name: 'sentry-request' },
  sentryFunction: { name: 'sentry-function' },
  createCsrfMiddleware: vi.fn<(options: { filter: CsrfFilter }) => unknown>(),
  createStart: vi.fn<(factory: () => StartOptions) => unknown>(),
}))

vi.mock('@sentry/tanstackstart-react', () => ({
  sentryGlobalRequestMiddleware: start.sentryRequest,
  sentryGlobalFunctionMiddleware: start.sentryFunction,
}))

vi.mock('@tanstack/react-start', () => ({
  createCsrfMiddleware: start.createCsrfMiddleware,
  createStart: start.createStart,
}))

/**
 * Re-evaluates `start.ts` on every call: the module registry caches it after the first import,
 * and mock call records may be cleared between tests, so each test builds its own instance.
 */
async function load() {
  vi.resetModules()
  start.createCsrfMiddleware.mockReturnValue(start.csrfMiddleware)
  await import('./start')
  const csrfCall = start.createCsrfMiddleware.mock.lastCall
  const startCall = start.createStart.mock.lastCall
  if (!csrfCall || !startCall) {
    throw new Error('start.ts did not build its instance')
  }
  const [options] = csrfCall
  const [factory] = startCall
  return { startInstance: factory(), filter: options.filter }
}

describe('start instance', () => {
  it('checks CSRF on server function calls only', async () => {
    const { filter } = await load()
    expect(filter({ handlerType: 'serverFn' })).toBe(true)
    expect(filter({ handlerType: 'router' })).toBe(false)
  })

  it('runs Sentry before the CSRF check and instruments server functions', async () => {
    const { startInstance } = await load()
    expect(startInstance.requestMiddleware).toEqual([
      start.sentryRequest,
      start.csrfMiddleware,
    ])
    expect(startInstance.functionMiddleware).toEqual([start.sentryFunction])
  })
})
