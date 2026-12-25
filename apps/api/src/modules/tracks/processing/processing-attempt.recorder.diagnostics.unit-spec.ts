import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { mockTransaction, type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { ProcessingAttemptRecorder } from './processing-attempt.recorder'
import { PROCESSING_LOG_LIMITS } from './processing-log/limits'

/** Structural stand-in for `@bitrate/converter`'s `FfmpegError`. */
class FakeFfmpegError extends Error {
  readonly timedOut = false
  readonly signal = null
  readonly exitCode = 1
  constructor(
    readonly stderrTail: string,
    readonly args: string[],
  ) {
    super('ffmpeg exited with code 1')
    this.name = 'FfmpegError'
  }
}

/** Asserts the RUNNING row was closed with (at least) these columns. */
function expectClosedWith(prisma: PrismaMock, columns: Record<string, unknown>): void {
  expect(prisma.trackProcessingAttempt.update).toHaveBeenCalledWith({
    where: { id: 'row-1' },
    data: expect.objectContaining(columns),
  })
}

describe('ProcessingAttemptRecorder.fail diagnostics', () => {
  let recorder: ProcessingAttemptRecorder
  let prisma: PrismaMock

  beforeEach(() => {
    jest.clearAllMocks()
    resetPrismaMock()
    prisma = prismaMock
    recorder = new ProcessingAttemptRecorder(prisma)
    mockTransaction(prisma)
    prisma.$executeRaw.mockResolvedValue(0 as never)
    prisma.trackProcessingAttempt.findFirst.mockResolvedValue({
      id: 'row-1',
      startedAt: new Date(),
    } as never)
    prisma.trackProcessingAttempt.update.mockResolvedValue({} as never)
  })

  const failWith = (error: unknown) =>
    recorder.fail({
      trackId: 'track-1',
      jobId: 'job-1',
      attempt: 1,
      step: 'UPLOAD',
      error,
      willRetry: false,
    })

  it('truncates the error message and stack to their column limits, keeping the head', async () => {
    const message = `M${'m'.repeat(PROCESSING_LOG_LIMITS.errorMessage * 2)}`
    const error = new Error(message)
    error.stack = `S${'s'.repeat(PROCESSING_LOG_LIMITS.errorStack * 2)}`

    await failWith(error)

    expectClosedWith(prisma, {
      errorMessage: message.slice(0, PROCESSING_LOG_LIMITS.errorMessage),
      errorStack: error.stack.slice(0, PROCESSING_LOG_LIMITS.errorStack),
    })
  })

  it('keeps the head of the command summary and the tail of stderr', async () => {
    const args = [`H${'a'.repeat(PROCESSING_LOG_LIMITS.commandSummary * 2)}`]
    const stderr = `${'e'.repeat(PROCESSING_LOG_LIMITS.stderrTail * 2)}T`

    await failWith(new FakeFfmpegError(stderr, args))

    expectClosedWith(prisma, {
      errorCode: 'FFMPEG_EXIT',
      exitCode: 1,
      commandSummary: args[0]?.slice(0, PROCESSING_LOG_LIMITS.commandSummary),
      stderrTail: stderr.slice(-PROCESSING_LOG_LIMITS.stderrTail),
    })
  })

  it('stores null stack and name for a thrown non-Error value', async () => {
    await failWith('plain string failure')

    expectClosedWith(prisma, {
      status: 'FAILED',
      errorName: null,
      errorStack: null,
      errorMessage: 'plain string failure',
      stepDetail: null,
      commandSummary: null,
      stderrTail: null,
    })
  })
})
