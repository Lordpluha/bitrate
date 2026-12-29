import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { mockTransaction, type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { ProcessingAttemptRecorder } from './processing-attempt.recorder'
import type { FinalizeProcessingAttemptInput } from './processing-attempt.types'

const FINALIZE_INPUT: FinalizeProcessingAttemptInput = {
  trackId: 'track-1',
  sourceFileName: 'track.mp3',
  jobId: 'job-1',
  attempt: 4,
  deadLetterJobId: 'failed-job-1-4',
  error: new Error('boom'),
}

describe('ProcessingAttemptRecorder.finalize and recordEnqueueFailure rows', () => {
  let recorder: ProcessingAttemptRecorder
  let prisma: PrismaMock

  beforeEach(() => {
    jest.clearAllMocks()
    resetPrismaMock()
    prisma = prismaMock
    recorder = new ProcessingAttemptRecorder(prisma)
    mockTransaction(prisma)
    prisma.$executeRaw.mockResolvedValue(0 as never)
    prisma.trackProcessingAttempt.update.mockResolvedValue({} as never)
    prisma.trackProcessingAttempt.create.mockResolvedValue({} as never)
  })

  it('looks up the newest row of exactly this attempt, whatever its status', async () => {
    prisma.trackProcessingAttempt.findFirst.mockResolvedValue(null as never)

    await recorder.finalize(FINALIZE_INPUT)

    expect(prisma.trackProcessingAttempt.findFirst).toHaveBeenCalledWith({
      where: { trackId: 'track-1', jobId: 'job-1', attempt: 4 },
      orderBy: { startedAt: 'desc' },
      select: { id: true, finishedAt: true, failedStep: true },
    })
  })

  it('keeps the finishedAt that fail() already stamped on the row', async () => {
    const finishedAt = new Date('2026-01-02T03:04:05.000Z')
    prisma.trackProcessingAttempt.findFirst.mockResolvedValue({
      id: 'row-1',
      finishedAt,
      failedStep: 'UPLOAD',
    } as never)

    const result = await recorder.finalize(FINALIZE_INPUT)

    expect(result).toBe('UPLOAD')
    expect(prisma.trackProcessingAttempt.update).toHaveBeenCalledWith({
      where: { id: 'row-1' },
      data: {
        status: 'FAILED',
        willRetry: false,
        deadLetterJobId: 'failed-job-1-4',
        finishedAt,
      },
    })
  })

  it('stamps a fresh finishedAt when the row was never closed', async () => {
    prisma.trackProcessingAttempt.findFirst.mockResolvedValue({
      id: 'row-1',
      finishedAt: null,
      failedStep: null,
    } as never)

    await recorder.finalize(FINALIZE_INPUT)

    expect(prisma.trackProcessingAttempt.update).toHaveBeenCalledWith({
      where: { id: 'row-1' },
      data: expect.objectContaining({ finishedAt: expect.any(Date) }),
    })
  })

  it('inserts a synthetic row that will not be retried', async () => {
    prisma.trackProcessingAttempt.findFirst.mockResolvedValue(null as never)

    await recorder.finalize(FINALIZE_INPUT)

    expect(prisma.trackProcessingAttempt.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        status: 'FAILED',
        willRetry: false,
        maxAttempts: 4,
        sourceFileName: 'track.mp3',
        jobId: 'job-1',
        errorName: 'Error',
        errorMessage: 'boom',
      }),
    })
  })

  it('records an enqueue failure as a row that will not be retried', async () => {
    await recorder.recordEnqueueFailure({
      trackId: 'track-1',
      sourceFileName: 'track.mp3',
      jobId: 'job-1',
      trigger: 'UPLOAD',
      error: new Error('Redis unavailable'),
    })

    expect(prisma.trackProcessingAttempt.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ status: 'FAILED', willRetry: false, retryable: true }),
    })
  })
})
