import { EventEmitter } from 'node:events'
import type { AddressInfo } from 'node:net'
import { createServer } from 'node:net'
import { PrismaService } from '@infra/prisma/prisma.service'
import {
  AUDIO_PROCESSING_DEAD_LETTER_QUEUE,
  AUDIO_PROCESSING_QUEUE,
} from '@infra/queues/audio-processing.queue'
import { STORAGE_SERVICE } from '@infra/storage/storage.constants'
import { jest } from '@jest/globals'
import { AudioProcessingConsumer } from '@modules/tracks/processing'
import { getQueueToken } from '@nestjs/bullmq'
import { ConfigService } from '@nestjs/config'
import { Test } from '@nestjs/testing'
import { WorkerHttpService } from './worker-http.service'

export const WORKER_METRICS_TOKEN = 'm'.repeat(32)

type JobCounts = Record<string, number>

/** Collaborator fakes a spec can steer, plus the service wired to them. */
export type WorkerHttpHarness = {
  service: WorkerHttpService
  port: number
  ping: jest.Mock<() => Promise<boolean>>
  healthCheck: jest.Mock<() => Promise<boolean>>
  jobCounts: jest.Mock<(...states: string[]) => Promise<JobCounts>>
  worker: EventEmitter
  get: (path: string, init?: RequestInit) => Promise<Response>
}

export type WorkerHttpHarnessOptions = {
  port?: number
  timeoutMs?: number
  metricsToken?: string | undefined
}

/** Finds a port nothing listens on, so the service's fixed-port listener can be reached. */
export async function freePort(): Promise<number> {
  const probe = createServer()
  await new Promise<void>((resolve) => probe.listen(0, '127.0.0.1', resolve))
  const { port } = probe.address() as AddressInfo
  await new Promise<void>((resolve) => probe.close(() => resolve()))
  return port
}

export async function createWorkerHttpHarness(
  options: WorkerHttpHarnessOptions = {},
): Promise<WorkerHttpHarness> {
  const port = options.port ?? (await freePort())
  const settings: Record<string, unknown> = {
    HEALTH_CHECK_TIMEOUT_MS: options.timeoutMs ?? 2_000,
    WORKER_HTTP_PORT: port,
    METRICS_TOKEN: 'metricsToken' in options ? options.metricsToken : WORKER_METRICS_TOKEN,
  }
  const ping = jest.fn<() => Promise<boolean>>().mockResolvedValue(true)
  const healthCheck = jest.fn<() => Promise<boolean>>().mockResolvedValue(true)
  const jobCounts = jest
    .fn<(...states: string[]) => Promise<JobCounts>>()
    .mockResolvedValue({ waiting: 2, active: 1, failed: 0, delayed: 0 })
  const deadLetterCounts = jest
    .fn<(...states: string[]) => Promise<JobCounts>>()
    .mockResolvedValue({ waiting: 6, active: 0, failed: 0, delayed: 0 })
  const worker = new EventEmitter()

  const moduleRef = await Test.createTestingModule({
    providers: [
      WorkerHttpService,
      { provide: PrismaService, useValue: { ping } },
      { provide: STORAGE_SERVICE, useValue: { healthCheck } },
      {
        provide: getQueueToken(AUDIO_PROCESSING_QUEUE),
        useValue: { name: AUDIO_PROCESSING_QUEUE, getJobCounts: jobCounts },
      },
      {
        provide: getQueueToken(AUDIO_PROCESSING_DEAD_LETTER_QUEUE),
        useValue: { name: AUDIO_PROCESSING_DEAD_LETTER_QUEUE, getJobCounts: deadLetterCounts },
      },
      { provide: AudioProcessingConsumer, useValue: { worker } },
      {
        provide: ConfigService,
        useValue: {
          get: (key: string) => settings[key],
          getOrThrow: (key: string) => settings[key],
        },
      },
    ],
  }).compile()

  return {
    service: moduleRef.get(WorkerHttpService),
    port,
    ping,
    healthCheck,
    jobCounts,
    worker,
    get: (path, init) => fetch(`http://127.0.0.1:${port}${path}`, init),
  }
}
