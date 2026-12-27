import { readdir, rm } from 'node:fs/promises'
import type { ConvertAudioJob } from '@infra/queues/audio-processing.queue'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import * as Sentry from '@sentry/nestjs'
import type { Job } from 'bullmq'
import {
  buildConsumerHarness,
  type ConsumerHarness,
} from './__tests__/fixtures/audio-processing.consumer.harness'
import { buildJob, jobData } from './__tests__/fixtures/audio-processing.fixtures'
import { runConversionPhases } from './audio-processing.phases'

jest.mock('./audio-processing.phases', () => ({ runConversionPhases: jest.fn() }))
jest.mock('../shared/audio-master', () => ({
  downloadObjectToFile: jest.fn().mockResolvedValue(undefined as never),
}))
jest.mock('../shared/audio-scratch', () => ({
  ...(jest.requireActual('../shared/audio-scratch') as object),
  createJobScratchDir: jest.fn().mockResolvedValue('/tmp/scratch' as never),
}))
jest.mock('node:fs/promises', () => ({ readdir: jest.fn(), rm: jest.fn() }))

const phasesMock = runConversionPhases as jest.MockedFunction<typeof runConversionPhases>
const readdirMock = readdir as unknown as jest.MockedFunction<() => Promise<string[]>>
const rmMock = rm as jest.MockedFunction<typeof rm>

/** A message longer than the 2 KiB error-message ceiling, with a recognisable head. */
const LONG_MESSAGE = `HEAD${'x'.repeat(3_000)}`

const finishedJob = (data: Record<string, unknown> = jobData, attemptsMade = 5) =>
  buildJob('convert-audio', data, {
    attemptsMade,
    opts: { attempts: 5 },
    finishedOn: 1,
  }) as Job<ConvertAudioJob>

describe('AudioProcessingConsumer attempt failure', () => {
  let h: ConsumerHarness

  beforeEach(() => {
    jest.clearAllMocks()
    h = buildConsumerHarness()
    readdirMock.mockResolvedValue([])
    rmMock.mockResolvedValue(undefined)
  })

  it('records the last attempt as not retrying', async () => {
    phasesMock.mockRejectedValue(new Error('boom'))
    const job = buildJob('convert-audio', jobData, { attemptsMade: 4, opts: { attempts: 5 } })

    await expect(h.consumer.process(job)).rejects.toThrow('boom')
    expect(h.recorder.fail).toHaveBeenCalledWith(expect.objectContaining({ willRetry: false }))
  })

  it('stores a truncated attempt error on the track', async () => {
    phasesMock.mockRejectedValue(new Error(LONG_MESSAGE))

    await expect(h.consumer.process(buildJob('convert-audio', jobData))).rejects.toThrow()
    const write = h.prisma.track.updateMany.mock.calls
      .map(([call]) => call.data as unknown as { processingError?: string })
      .find((data) => data.processingError !== undefined && data.processingError !== null)
    expect(write?.processingError).toHaveLength(2_048)
    expect(write?.processingError?.startsWith('HEAD')).toBe(true)
  })
})

describe('AudioProcessingConsumer.onFailed', () => {
  let h: ConsumerHarness

  beforeEach(() => {
    jest.clearAllMocks()
    h = buildConsumerHarness()
  })

  it('ignores an event without a job', async () => {
    await expect(h.consumer.onFailed(undefined, new Error('x'))).resolves.toBeUndefined()
    expect(h.prisma.track.updateMany).not.toHaveBeenCalled()
  })

  it('ignores a finished job of another name', async () => {
    const job = buildJob('other', jobData, { finishedOn: 1 }) as Job<ConvertAudioJob>

    await h.consumer.onFailed(job, new Error('x'))

    expect(h.prisma.track.updateMany).not.toHaveBeenCalled()
  })

  it('stores a truncated failure message on the track', async () => {
    await h.consumer.onFailed(finishedJob(), new Error(LONG_MESSAGE))

    const write = h.prisma.track.updateMany.mock.calls[0]?.[0]
    const data = write?.data as unknown as { processingError: string } | undefined
    expect(data?.processingError).toHaveLength(2_048)
    expect(data?.processingError.startsWith('HEAD')).toBe(true)
  })

  it('tags the report with the failed step and the job trigger', async () => {
    h.recorder.finalize.mockResolvedValueOnce('UPLOAD' as never)

    await h.consumer.onFailed(finishedJob({ ...jobData, trigger: 'REPROCESS' }), new Error('x'))

    expect(Sentry.captureException).toHaveBeenCalledWith(expect.any(Error), {
      tags: {
        trackId: 'track-1',
        jobId: 'job-1',
        step: 'UPLOAD',
        errorCode: 'UNKNOWN',
        trigger: 'REPROCESS',
      },
      fingerprint: ['audio-processing', 'UNKNOWN', 'UPLOAD'],
    })
  })

  it('falls back to an unknown step and the upload trigger', async () => {
    h.recorder.finalize.mockResolvedValueOnce(null as never)

    await h.consumer.onFailed(finishedJob(), new Error('x'))

    expect(Sentry.captureException).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({
        tags: expect.objectContaining({ step: 'unknown', trigger: 'UPLOAD' }),
      }),
    )
  })

  it('reports a settle failure to Sentry under its own fingerprint', async () => {
    h.prisma.track.updateMany.mockRejectedValue(new Error('db down'))

    await h.consumer.onFailed(finishedJob(), new Error('x'))

    expect(Sentry.captureException).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'db down' }),
      {
        tags: { trackId: 'track-1', jobId: 'job-1' },
        fingerprint: ['audio-processing', 'SETTLE_FAILED'],
      },
    )
  })

  it('settles the release of a permanently failed release track', async () => {
    h.prisma.releaseTrack.findFirst.mockResolvedValue({ releaseId: 'release-1' } as never)

    await h.consumer.onFailed(finishedJob(), new Error('x'))

    expect(h.releasePublishing.add).toHaveBeenCalledWith(
      'track-settled',
      { trackId: 'track-1' },
      expect.objectContaining({ jobId: expect.stringMatching(/^track-settled-track-1-\d+$/) }),
    )
  })

  it('queues no release event for a standalone track', async () => {
    await h.consumer.onFailed(finishedJob(), new Error('x'))

    expect(h.releasePublishing.add).not.toHaveBeenCalled()
  })
})
