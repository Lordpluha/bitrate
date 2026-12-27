import { RELEASE_PUBLISHING_JOBS } from '@infra/queues/release-publishing.queue'
import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { type Job, UnrecoverableError } from 'bullmq'
import { mockDeep } from 'jest-mock-extended'
import { ReleasePublishingConsumer } from './release-publishing.consumer'
import type { ReleasePublishingService } from './release-publishing.service'

const RELEASE_ID = '0b7c4c1e-6f0a-4d4e-9a39-2d6b2c0e9a11'

interface FailedJobInput {
  name?: string
  data?: unknown
  attemptsMade: number
  attempts?: number
}

const failedJob = ({ name, data, attemptsMade, attempts }: FailedJobInput) =>
  ({
    name: name ?? RELEASE_PUBLISHING_JOBS.PUBLISH,
    id: 'job-1',
    data: data ?? { releaseId: RELEASE_ID },
    attemptsMade,
    opts: attempts === undefined ? {} : { attempts },
  }) as Job

const setup = () => {
  const publishing = mockDeep<ReleasePublishingService>()
  const consumer = new ReleasePublishingConsumer(publishing)
  const logger = Reflect.get(consumer, 'logger') as { error: (...args: unknown[]) => void }
  const error = jest.spyOn(logger, 'error').mockImplementation(() => undefined)
  return { publishing, consumer, error }
}

describe('ReleasePublishingConsumer.onFailed', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('marks the release failed and logs it after the last attempt', async () => {
    const { publishing, consumer, error } = setup()

    await consumer.onFailed(failedJob({ attemptsMade: 5, attempts: 5 }), new Error('disk full'))

    expect(publishing.markFailed).toHaveBeenCalledWith(RELEASE_ID)
    expect(error).toHaveBeenCalledWith(expect.stringContaining(RELEASE_ID))
    expect(error).toHaveBeenCalledWith(expect.stringContaining('disk full'))
  })

  it('treats a job without an attempts option as final after its first attempt', async () => {
    const { publishing, consumer } = setup()

    await consumer.onFailed(failedJob({ attemptsMade: 1 }), new Error('boom'))

    expect(publishing.markFailed).toHaveBeenCalledWith(RELEASE_ID)
  })

  it('leaves the release alone while retries remain', async () => {
    const { publishing, consumer, error } = setup()

    await consumer.onFailed(failedJob({ attemptsMade: 1, attempts: 5 }), new Error('hiccup'))

    expect(publishing.markFailed).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
  })

  it('marks the release failed at once for an unrecoverable error', async () => {
    const { publishing, consumer } = setup()

    await consumer.onFailed(
      failedJob({ attemptsMade: 1, attempts: 5 }),
      new UnrecoverableError('bad'),
    )

    expect(publishing.markFailed).toHaveBeenCalledWith(RELEASE_ID)
  })

  it('ignores failures of other job names', async () => {
    const { publishing, consumer } = setup()

    await consumer.onFailed(
      failedJob({ name: RELEASE_PUBLISHING_JOBS.TRACK_SETTLED, attemptsMade: 5, attempts: 5 }),
      new UnrecoverableError('bad'),
    )

    expect(publishing.markFailed).not.toHaveBeenCalled()
  })

  it('ignores a failure event without a job', async () => {
    const { publishing, consumer } = setup()

    await expect(consumer.onFailed(undefined, new Error('lost'))).resolves.toBeUndefined()

    expect(publishing.markFailed).not.toHaveBeenCalled()
  })

  it('skips a final failure whose job data is malformed', async () => {
    const { publishing, consumer, error } = setup()

    await consumer.onFailed(
      failedJob({ data: { releaseId: 'nope' }, attemptsMade: 5, attempts: 5 }),
      new Error('boom'),
    )

    expect(publishing.markFailed).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
  })
})
