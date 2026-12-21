import { PROMETHEUS_CONTENT_TYPE } from '@infra/observability/metrics.service'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import {
  createWorkerHttpHarness,
  WORKER_METRICS_TOKEN,
  type WorkerHttpHarness,
} from './worker-http.service.fixtures'

const started: WorkerHttpHarness[] = []

async function boot(...args: Parameters<typeof createWorkerHttpHarness>) {
  const harness = await createWorkerHttpHarness(...args)
  started.push(harness)
  await harness.service.onApplicationBootstrap()
  return harness
}

const authorised = { headers: { authorization: `Bearer ${WORKER_METRICS_TOKEN}` } }

beforeEach(() => {
  jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined)
})

afterEach(async () => {
  await Promise.all(started.splice(0).map((harness) => harness.service.onApplicationShutdown()))
  jest.restoreAllMocks()
})

describe('WorkerHttpService bootstrap', () => {
  it('is listening on the configured port once bootstrap resolves', async () => {
    const { get } = await boot()

    const response = await get('/health/live')

    expect(response.status).toBe(200)
  })

  it('reports ready when postgres, redis and storage all answer', async () => {
    const { get, ping, healthCheck, jobCounts } = await boot()

    const response = await get('/health/ready')

    expect(response.status).toBe(200)
    expect(ping).toHaveBeenCalled()
    expect(healthCheck).toHaveBeenCalled()
    expect(jobCounts).toHaveBeenCalledWith('waiting')
  })

  it('reports not ready when postgres does not answer', async () => {
    const { get, ping } = await boot()
    ping.mockRejectedValue(new Error('postgres down'))

    expect((await get('/health/ready')).status).toBe(503)
  })

  it('reports not ready when redis does not answer', async () => {
    const { get, jobCounts } = await boot()
    jobCounts.mockRejectedValue(new Error('redis down'))

    expect((await get('/health/ready')).status).toBe(503)
  })

  it('reports not ready when storage says it is unhealthy', async () => {
    const { get, healthCheck } = await boot()
    healthCheck.mockResolvedValue(false)

    expect((await get('/health/ready')).status).toBe(503)
  })

  it('bounds each probe by the configured health check timeout', async () => {
    const { get, ping } = await boot({ timeoutMs: 20 })
    ping.mockReturnValue(new Promise<boolean>(() => undefined))

    expect((await get('/health/ready')).status).toBe(503)
  })

  it('serves both queues and the observed worker jobs on /metrics', async () => {
    const { get, worker } = await boot()
    worker.emit('completed', { processedOn: 1_000, finishedOn: 2_000 })

    const response = await get('/metrics', authorised)
    const body = await response.text()

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe(PROMETHEUS_CONTENT_TYPE)
    expect(body).toContain('bitrate_worker_queue_jobs{queue="audio-processing",state="waiting"} 2')
    expect(body).toContain(
      'bitrate_worker_queue_jobs{queue="audio-processing-dead-letter",state="waiting"} 6',
    )
    expect(body).toContain('bitrate_worker_jobs_total{outcome="completed"} 1')
  })

  it('rejects a metrics scrape without the configured token', async () => {
    const { get } = await boot()

    expect((await get('/metrics')).status).toBe(401)
  })

  it('switches /metrics off when no metrics token is configured', async () => {
    const { get } = await boot({ metricsToken: undefined })

    expect((await get('/metrics', authorised)).status).toBe(404)
  })
})
