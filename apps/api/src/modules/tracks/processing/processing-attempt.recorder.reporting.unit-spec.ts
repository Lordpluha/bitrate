import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import * as Sentry from '@sentry/nestjs'
import { mockTransaction, type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { ProcessingAttemptRecorder } from './processing-attempt.recorder'

/** Silences and records `Logger#error` for every recorder instance. */
const spyOnLoggerError = () =>
  jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined)

describe('ProcessingAttemptRecorder failure reporting', () => {
  let recorder: ProcessingAttemptRecorder
  let prisma: PrismaMock
  let logError: ReturnType<typeof spyOnLoggerError>
  const dbDown = new Error('db down')

  beforeEach(() => {
    jest.clearAllMocks()
    resetPrismaMock()
    prisma = prismaMock
    logError = spyOnLoggerError()
    recorder = new ProcessingAttemptRecorder(prisma)
    mockTransaction(prisma)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  const expectReported = (operation: string, ids: { trackId?: string; jobId?: string }) => {
    expect(Sentry.captureException).toHaveBeenCalledWith(dbDown, {
      tags: { subsystem: 'processing-log', operation, ...ids },
    })
    expect(logError).toHaveBeenCalledWith(
      expect.stringContaining(`ProcessingAttemptRecorder.${operation} failed`),
      dbDown.stack,
    )
    expect(logError).toHaveBeenCalledWith(expect.stringContaining('"jobId":"job-1"'), dbDown.stack)
  }

  it('tags a start failure with the track and job', async () => {
    prisma.trackProcessingAttempt.updateMany.mockRejectedValue(dbDown as never)

    await recorder.start({
      trackId: 'track-1',
      sourceFileName: 'track.mp3',
      jobId: 'job-1',
      attempt: 1,
      maxAttempts: 5,
      trigger: 'UPLOAD',
    })

    expectReported('start', { trackId: 'track-1', jobId: 'job-1' })
  })

  it('tags a terminal-write failure with its operation, track and job', async () => {
    prisma.$transaction.mockRejectedValueOnce(dbDown as never)

    await recorder.succeed({ trackId: 'track-1', jobId: 'job-1', attempt: 1 })

    expectReported('succeed', { trackId: 'track-1', jobId: 'job-1' })
  })

  it('tags a markStalledByJob failure with the job only', async () => {
    prisma.trackProcessingAttempt.updateMany.mockRejectedValue(dbDown as never)

    await recorder.markStalledByJob('job-1')

    expectReported('markStalledByJob', { jobId: 'job-1' })
  })

  it('tags a finalize failure with the track and job', async () => {
    prisma.$transaction.mockRejectedValueOnce(dbDown as never)

    await recorder.finalize({
      trackId: 'track-1',
      sourceFileName: 'track.mp3',
      jobId: 'job-1',
      attempt: 1,
      deadLetterJobId: 'dlq-1',
      error: new Error('boom'),
    })

    expectReported('finalize', { trackId: 'track-1', jobId: 'job-1' })
  })

  it('tags an enqueue-failure write failure with the track and job', async () => {
    prisma.$transaction.mockRejectedValueOnce(dbDown as never)

    await recorder.recordEnqueueFailure({
      trackId: 'track-1',
      sourceFileName: 'track.mp3',
      jobId: 'job-1',
      trigger: 'UPLOAD',
      error: new Error('Redis unavailable'),
    })

    expectReported('recordEnqueueFailure', { trackId: 'track-1', jobId: 'job-1' })
  })
})
