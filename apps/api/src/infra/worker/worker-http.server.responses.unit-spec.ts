import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { createWorkerHttpServer, type WorkerHttpOptions } from './worker-http.server'

const TOKEN = 'w'.repeat(32)
/** A distinctive probe timeout, so the probe timers can be told apart from any other timer. */
const PROBE_TIMEOUT_MS = 43_210

const servers: ReturnType<typeof createWorkerHttpServer>[] = []

async function start(fixture: Partial<WorkerHttpOptions> = {}) {
  const server = createWorkerHttpServer({
    checks: { postgres: async () => true, redis: async () => true },
    timeoutMs: PROBE_TIMEOUT_MS,
    renderMetrics: async () => 'bitrate_worker_fake 1\n',
    contentType: 'text/plain; version=0.0.4; charset=utf-8',
    metricsToken: TOKEN,
    ...fixture,
  })
  servers.push(server)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  return (path: string, init?: RequestInit) => fetch(`http://127.0.0.1:${port}${path}`, init)
}

afterEach(async () => {
  jest.restoreAllMocks()
  await Promise.all(
    servers.splice(0).map((server) => new Promise((resolve) => server.close(resolve))),
  )
})

describe('worker http server error responses', () => {
  it('answers a non-GET method with Allow: GET and an error body', async () => {
    const get = await start()

    const response = await get('/health/live', { method: 'POST' })

    expect(response.headers.get('allow')).toBe('GET')
    expect(await response.json()).toEqual({ status: 'error' })
  })

  it.each([
    ['an unknown path', '/admin', {}, undefined],
    ['metrics without a configured token', '/metrics', { metricsToken: undefined }, TOKEN],
    ['metrics with a wrong token', '/metrics', {}, 'x'.repeat(32)],
  ])('answers %s with an error body', async (_label, path, fixture, token) => {
    const get = await start(fixture)

    const response = await get(path, token ? { headers: { authorization: `Bearer ${token}` } } : {})

    expect(await response.json()).toEqual({ status: 'error' })
  })

  it('answers a failed metrics render with a 500 error body', async () => {
    const get = await start({ renderMetrics: () => Promise.reject(new Error('boom')) })

    const response = await get('/metrics', { headers: { authorization: `Bearer ${TOKEN}` } })

    expect(response.status).toBe(500)
    expect(await response.json()).toEqual({ status: 'error' })
  })

  it('drops the connection when the failure happens after the headers went out', async () => {
    const notText = (async () => 42) as unknown as WorkerHttpOptions['renderMetrics']
    const get = await start({ renderMetrics: notText })

    await expect(
      get('/metrics', { headers: { authorization: `Bearer ${TOKEN}` } }).then((r) => r.text()),
    ).rejects.toThrow()
  })
})

describe('worker http server readiness timers', () => {
  it('clears every probe timeout once the probes answer, so none outlives the request', async () => {
    const setSpy = jest.spyOn(global, 'setTimeout')
    const clearSpy = jest.spyOn(global, 'clearTimeout')
    const get = await start()

    expect((await get('/health/ready')).status).toBe(200)

    const probeTimers = setSpy.mock.results
      .filter((_, index) => setSpy.mock.calls[index]?.[1] === PROBE_TIMEOUT_MS)
      .map((result) => result.value)
    expect(probeTimers).toHaveLength(2)
    for (const timer of probeTimers) {
      expect(clearSpy.mock.calls.some(([cleared]) => cleared === timer)).toBe(true)
    }
  })
})
