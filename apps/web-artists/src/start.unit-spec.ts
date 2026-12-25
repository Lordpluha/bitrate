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

async function load() {
  start.createCsrfMiddleware.mockReturnValue(start.csrfMiddleware)
  await import('./start')
  const csrfCall = start.createCsrfMiddleware.mock.calls[0]
  const startCall = start.createStart.mock.calls[0]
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
