import { RELEASE_PUBLISHING_JOBS } from '@infra/queues/release-publishing.queue'
import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { type Job, UnrecoverableError } from 'bullmq'
import { mockDeep } from 'jest-mock-extended'
import { ReleasePublishingConsumer } from './release-publishing.consumer'
import type { ReleasePublishingService } from './release-publishing.service'

const RELEASE_ID = '0b7c4c1e-6f0a-4d4e-9a39-2d6b2c0e9a11'
const TRACK_ID = '5f1d2a3b-8c4e-4f6a-9b7c-1e2d3f4a5b6c'

const setup = () => {
  const publishing = mockDeep<ReleasePublishingService>()
  const consumer = new ReleasePublishingConsumer(publishing)
  const logger = Reflect.get(consumer, 'logger') as { warn: (...args: unknown[]) => void }
  const warn = jest.spyOn(logger, 'warn').mockImplementation(() => undefined)
  return { publishing, consumer, warn }
}

const job = (name: string, data: unknown) => ({ name, id: 'job-1', data }) as Job

describe('ReleasePublishingConsumer.process', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('materializes the release of a publish job', async () => {
    const { publishing, consumer, warn } = setup()

    await consumer.process(job(RELEASE_PUBLISHING_JOBS.PUBLISH, { releaseId: RELEASE_ID }))

    expect(publishing.materialize).toHaveBeenCalledWith(RELEASE_ID)
    expect(publishing.trackSettled).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })

  it('rejects a malformed publish job as unrecoverable without materializing', async () => {
    const { publishing, consumer } = setup()

    await expect(
      consumer.process(job(RELEASE_PUBLISHING_JOBS.PUBLISH, { releaseId: 'nope' })),
    ).rejects.toBeInstanceOf(UnrecoverableError)
    expect(publishing.materialize).not.toHaveBeenCalled()
  })

  it('settles the track of a track-settled job', async () => {
    const { publishing, consumer, warn } = setup()

    await consumer.process(job(RELEASE_PUBLISHING_JOBS.TRACK_SETTLED, { trackId: TRACK_ID }))

    expect(publishing.trackSettled).toHaveBeenCalledWith(TRACK_ID)
    expect(publishing.materialize).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })

  it('rejects a malformed track-settled job as unrecoverable without settling', async () => {
    const { publishing, consumer } = setup()

    await expect(
      consumer.process(job(RELEASE_PUBLISHING_JOBS.TRACK_SETTLED, { releaseId: RELEASE_ID })),
    ).rejects.toBeInstanceOf(UnrecoverableError)
    expect(publishing.trackSettled).not.toHaveBeenCalled()
  })

  it('warns about and ignores a job with an unknown name', async () => {
    const { publishing, consumer, warn } = setup()

    await expect(consumer.process(job('other', { releaseId: RELEASE_ID }))).resolves.toBeUndefined()

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('other'))
    expect(publishing.materialize).not.toHaveBeenCalled()
    expect(publishing.trackSettled).not.toHaveBeenCalled()
  })
})
