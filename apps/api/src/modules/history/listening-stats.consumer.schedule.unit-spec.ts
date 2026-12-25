import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import type { Job, Queue } from 'bullmq'
import {
  LISTENING_STATS_EVERY_MS,
  LISTENING_STATS_JOB,
  LISTENING_STATS_SCHEDULER_ID,
  ListeningStatsConsumer,
} from './listening-stats.consumer'
import type { ListeningStatsService } from './listening-stats.service'

const makeStats = () =>
  ({ recompute: jest.fn(async () => undefined) }) as unknown as jest.Mocked<ListeningStatsService>
const makeQueue = () =>
  ({ upsertJobScheduler: jest.fn(async () => ({})) }) as unknown as jest.Mocked<Queue>

describe('ListeningStatsConsumer schedule', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('refreshes the listening numbers every fifteen minutes', () => {
    expect(LISTENING_STATS_EVERY_MS).toBe(900_000)
  })

  it('keeps a bounded number of finished and failed recompute jobs', async () => {
    const queue = makeQueue()

    await new ListeningStatsConsumer(makeStats(), queue).onModuleInit()

    expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
      LISTENING_STATS_SCHEDULER_ID,
      { every: 900_000 },
      { name: LISTENING_STATS_JOB, opts: { removeOnComplete: 100, removeOnFail: 500 } },
    )
  })

  it('warns about a job it does not know instead of recomputing', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
    const stats = makeStats()

    await new ListeningStatsConsumer(stats, makeQueue()).process({
      name: 'something-else',
      data: {},
    } as Job)

    expect(warn).toHaveBeenCalledTimes(1)
    expect(stats.recompute).not.toHaveBeenCalled()
  })

  it('does not warn about a recompute job', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)

    await new ListeningStatsConsumer(makeStats(), makeQueue()).process({
      name: LISTENING_STATS_JOB,
      data: {},
    } as Job)

    expect(warn).not.toHaveBeenCalled()
  })
})
