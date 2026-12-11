import { describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import type { Job, Queue } from 'bullmq'
import {
  TRACK_SIMILARITY_CRON,
  TRACK_SIMILARITY_JOB,
  TRACK_SIMILARITY_SCHEDULER_ID,
  TrackSimilarityConsumer,
} from './track-similarity.consumer'
import type { TrackSimilarityService } from './track-similarity.service'

const makeSimilarity = () =>
  ({ rebuild: jest.fn(async () => 0) }) as unknown as jest.Mocked<TrackSimilarityService>
const makeQueue = () =>
  ({ upsertJobScheduler: jest.fn(async () => ({})) }) as unknown as jest.Mocked<Queue>

describe('TrackSimilarityConsumer', () => {
  it('schedules one nightly rebuild when the module starts', async () => {
    const queue = makeQueue()

    await new TrackSimilarityConsumer(makeSimilarity(), queue).onModuleInit()

    expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
      TRACK_SIMILARITY_SCHEDULER_ID,
      { pattern: TRACK_SIMILARITY_CRON, tz: 'UTC' },
      {
        name: TRACK_SIMILARITY_JOB,
        opts: { removeOnComplete: 30, removeOnFail: 100 },
      },
    )
  })

  it('rebuilds the similarity for a rebuild job', async () => {
    const similarity = makeSimilarity()

    await new TrackSimilarityConsumer(similarity, makeQueue()).process({
      name: TRACK_SIMILARITY_JOB,
      data: {},
    } as Job)

    expect(similarity.rebuild).toHaveBeenCalledTimes(1)
  })

  it('ignores jobs it does not know', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
    const similarity = makeSimilarity()

    await new TrackSimilarityConsumer(similarity, makeQueue()).process({
      name: 'something-else',
      data: {},
    } as Job)

    expect(similarity.rebuild).not.toHaveBeenCalled()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('something-else'))
  })
})
