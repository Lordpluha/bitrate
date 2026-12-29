import * as os from 'node:os'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { mockTransaction, type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { ProcessingAttemptRecorder } from './processing-attempt.recorder'
import type { StartProcessingAttemptInput } from './processing-attempt.types'

const START_INPUT: StartProcessingAttemptInput = {
  trackId: 'track-1',
  sourceFileName: 'track.mp3',
  jobId: 'job-1',
  attempt: 1,
  maxAttempts: 5,
  trigger: 'UPLOAD',
}

describe('ProcessingAttemptRecorder rows', () => {
  let prisma: PrismaMock
  const originalRelease = process.env.SENTRY_RELEASE

  beforeEach(() => {
    jest.clearAllMocks()
    resetPrismaMock()
    prisma = prismaMock
    mockTransaction(prisma)
    prisma.$executeRaw.mockResolvedValue(0 as never)
    prisma.trackProcessingAttempt.updateMany.mockResolvedValue({ count: 0 } as never)
    prisma.trackProcessingAttempt.create.mockResolvedValue({} as never)
    prisma.trackProcessingAttempt.update.mockResolvedValue({} as never)
  })

  afterEach(() => {
    if (originalRelease === undefined) delete process.env.SENTRY_RELEASE
    else process.env.SENTRY_RELEASE = originalRelease
    jest.restoreAllMocks()
  })

  it('stamps the worker host, pid and Sentry release onto the RUNNING row', async () => {
    process.env.SENTRY_RELEASE = 'api@1.2.3'
    const recorder = new ProcessingAttemptRecorder(prisma)

    await recorder.start(START_INPUT)

    expect(prisma.trackProcessingAttempt.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        workerHost: os.hostname(),
        workerPid: process.pid,
        workerRelease: 'api@1.2.3',
      }),
    })
  })

  it('stores a null release when SENTRY_RELEASE is unset or empty', async () => {
    process.env.SENTRY_RELEASE = ''
    const recorder = new ProcessingAttemptRecorder(prisma)

    await recorder.start(START_INPUT)

    expect(prisma.trackProcessingAttempt.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ workerRelease: null }),
    })
  })

  it('opens a RUNNING row with null probe columns when the job carries no input probe', async () => {
    const recorder = new ProcessingAttemptRecorder(prisma)

    await recorder.start(START_INPUT)

    expect(prisma.trackProcessingAttempt.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        status: 'RUNNING',
        inputBytes: null,
        inputCodec: null,
        inputContainer: null,
        inputBitrateKbps: null,
        inputDurationSec: null,
      }),
    })
  })

  it('copies every probe column from the input probe', async () => {
    const recorder = new ProcessingAttemptRecorder(prisma)

    await recorder.start({
      ...START_INPUT,
      input: { bytes: 2_000, codec: 'flac', container: 'ogg', bitrateKbps: 900, durationSec: 61 },
    })

    expect(prisma.trackProcessingAttempt.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        sourceFileName: 'track.mp3',
        inputBytes: 2_000,
        inputCodec: 'flac',
        inputContainer: 'ogg',
        inputBitrateKbps: 900,
        inputDurationSec: 61,
      }),
    })
  })

  it('looks up the newest RUNNING row of exactly this attempt before closing it', async () => {
    prisma.trackProcessingAttempt.findFirst.mockResolvedValue(null as never)
    const recorder = new ProcessingAttemptRecorder(prisma)

    await recorder.succeed({ trackId: 'track-1', jobId: 'job-1', attempt: 3 })

    expect(prisma.trackProcessingAttempt.findFirst).toHaveBeenCalledWith({
      where: { trackId: 'track-1', jobId: 'job-1', attempt: 3, status: 'RUNNING' },
      orderBy: { startedAt: 'desc' },
      select: { id: true, startedAt: true },
    })
  })

  it('stamps the elapsed time since the row started as durationMs', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(1_000_000)
    prisma.trackProcessingAttempt.findFirst.mockResolvedValue({
      id: 'row-1',
      startedAt: new Date(994_000),
    } as never)
    const recorder = new ProcessingAttemptRecorder(prisma)

    await recorder.succeed({ trackId: 'track-1', jobId: 'job-1', attempt: 1 })

    expect(prisma.trackProcessingAttempt.update).toHaveBeenCalledWith({
      where: { id: 'row-1' },
      data: expect.objectContaining({ status: 'SUCCEEDED', durationMs: 6_000 }),
    })
  })

  it('stamps worker columns onto a synthetic finalize row and an enqueue-failure row', async () => {
    process.env.SENTRY_RELEASE = 'api@9.9.9'
    prisma.trackProcessingAttempt.findFirst.mockResolvedValue(null as never)
    const recorder = new ProcessingAttemptRecorder(prisma)
    const worker = { workerHost: os.hostname(), workerPid: process.pid, workerRelease: 'api@9.9.9' }

    await recorder.finalize({
      trackId: 'track-1',
      sourceFileName: 'track.mp3',
      jobId: 'job-1',
      attempt: 2,
      deadLetterJobId: 'dlq-1',
      error: new Error('boom'),
    })
    await recorder.recordEnqueueFailure({
      trackId: 'track-1',
      sourceFileName: 'track.mp3',
      jobId: 'job-1',
      trigger: 'UPLOAD',
      error: new Error('Redis unavailable'),
    })

    const create = prisma.trackProcessingAttempt.create
    expect(create).toHaveBeenNthCalledWith(1, { data: expect.objectContaining(worker) })
    expect(create).toHaveBeenNthCalledWith(2, { data: expect.objectContaining(worker) })
  })
})
