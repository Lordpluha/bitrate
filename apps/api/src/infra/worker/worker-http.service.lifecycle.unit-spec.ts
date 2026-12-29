import type { AddressInfo } from 'node:net'
import { createServer, type Server } from 'node:net'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import { createWorkerHttpHarness } from './worker-http.service.fixtures'

let blocker: Server | undefined

beforeEach(() => {
  jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined)
})

afterEach(async () => {
  const server = blocker
  blocker = undefined
  if (server) await new Promise<void>((resolve) => server.close(() => resolve()))
  jest.restoreAllMocks()
})

describe('WorkerHttpService listen failures', () => {
  it('rejects bootstrap when the port is already taken', async () => {
    const taken = createServer()
    blocker = taken
    await new Promise<void>((resolve) => taken.listen(0, resolve))
    const { port } = taken.address() as AddressInfo
    const { service } = await createWorkerHttpHarness({ port })

    await expect(service.onApplicationBootstrap()).rejects.toMatchObject({ code: 'EADDRINUSE' })
  })
})

describe('WorkerHttpService shutdown', () => {
  it('does nothing when the listener never started', async () => {
    const { service } = await createWorkerHttpHarness()

    await expect(service.onApplicationShutdown()).resolves.toBeUndefined()
  })

  it('stops accepting connections and tolerates a second shutdown', async () => {
    const { service, get } = await createWorkerHttpHarness()
    await service.onApplicationBootstrap()
    expect((await get('/health/live')).status).toBe(200)

    await service.onApplicationShutdown()

    await expect(get('/health/live')).rejects.toThrow()
    await expect(service.onApplicationShutdown()).resolves.toBeUndefined()
  })

  it('cuts an in-flight request instead of waiting for it to finish', async () => {
    const { service, get, ping } = await createWorkerHttpHarness({ timeoutMs: 60_000 })
    let finishPing: (healthy: boolean) => void = () => undefined
    let pingStarted: () => void = () => undefined
    const started = new Promise<void>((resolve) => {
      pingStarted = resolve
    })
    ping.mockImplementation(
      () =>
        new Promise<boolean>((resolve) => {
          finishPing = resolve
          pingStarted()
        }),
    )
    await service.onApplicationBootstrap()
    const pending = get('/health/ready')
    // fetch errors come from Node's realm, so `toThrow` is used rather than `instanceof Error`.
    pending.catch(() => undefined)
    await started

    await service.onApplicationShutdown()

    await expect(pending).rejects.toThrow()
    finishPing(true)
  })
})
