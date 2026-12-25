import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import type { Job, Queue } from 'bullmq'
import type { RecommendationEventsService } from '../feedback/recommendation-events.service'
import type { PlaybackEventsService } from './playback-events.service'
import {
  PLAYBACK_EVENTS_RETENTION_EVERY_MS,
  PLAYBACK_EVENTS_RETENTION_JOB,
  PLAYBACK_EVENTS_RETENTION_SCHEDULER_ID,
  PlaybackEventsRetentionConsumer,
} from './playback-events-retention.consumer'

const makeEvents = () =>
  ({ removeExpired: jest.fn(async () => 0) }) as unknown as jest.Mocked<PlaybackEventsService>
const makeRecommendationEvents = () =>
  ({ removeExpired: jest.fn(async () => 0) }) as unknown as jest.Mocked<RecommendationEventsService>
const makeQueue = () =>
  ({ upsertJobScheduler: jest.fn(async () => ({})) }) as unknown as jest.Mocked<Queue>

describe('PlaybackEventsRetentionConsumer', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined)
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('schedules one daily removal when the module starts', async () => {
    const queue = makeQueue()
    const consumer = new PlaybackEventsRetentionConsumer(
      makeEvents(),
      makeRecommendationEvents(),
      queue,
    )

    await consumer.onModuleInit()

    expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
      PLAYBACK_EVENTS_RETENTION_SCHEDULER_ID,
      { every: PLAYBACK_EVENTS_RETENTION_EVERY_MS },
      { name: PLAYBACK_EVENTS_RETENTION_JOB, opts: { removeOnComplete: 30, removeOnFail: 100 } },
    )
    expect(PLAYBACK_EVENTS_RETENTION_EVERY_MS).toBe(86_400_000)
  })

  it('removes expired events for a removal job', async () => {
    const events = makeEvents()
    const consumer = new PlaybackEventsRetentionConsumer(
      events,
      makeRecommendationEvents(),
      makeQueue(),
    )

    await consumer.process({ name: PLAYBACK_EVENTS_RETENTION_JOB, data: {} } as Job)

    expect(events.removeExpired).toHaveBeenCalledTimes(1)
    expect(Logger.prototype.log).not.toHaveBeenCalled()
  })

  it('reports how many expired events a run removed', async () => {
    const events = makeEvents()
    events.removeExpired.mockResolvedValue(1)
    const consumer = new PlaybackEventsRetentionConsumer(
      events,
      makeRecommendationEvents(),
      makeQueue(),
    )

    await consumer.process({ name: PLAYBACK_EVENTS_RETENTION_JOB, data: {} } as Job)

    expect(Logger.prototype.log).toHaveBeenCalledTimes(1)
    expect(Logger.prototype.log).toHaveBeenCalledWith('Removed 1 expired playback events')
  })

  it('reports how many expired recommendation events a run removed', async () => {
    const recommendationEvents = makeRecommendationEvents()
    recommendationEvents.removeExpired.mockResolvedValue(2)
    const consumer = new PlaybackEventsRetentionConsumer(
      makeEvents(),
      recommendationEvents,
      makeQueue(),
    )

    await consumer.process({ name: PLAYBACK_EVENTS_RETENTION_JOB, data: {} } as Job)

    expect(Logger.prototype.log).toHaveBeenCalledTimes(1)
    expect(Logger.prototype.log).toHaveBeenCalledWith('Removed 2 expired recommendation events')
  })

  it('removes expired recommendation events in the same job', async () => {
    const recommendationEvents = makeRecommendationEvents()
    const consumer = new PlaybackEventsRetentionConsumer(
      makeEvents(),
      recommendationEvents,
      makeQueue(),
    )

    await consumer.process({ name: PLAYBACK_EVENTS_RETENTION_JOB, data: {} } as Job)

    expect(recommendationEvents.removeExpired).toHaveBeenCalledTimes(1)
  })

  it('ignores jobs it does not know', async () => {
    const events = makeEvents()
    const consumer = new PlaybackEventsRetentionConsumer(
      events,
      makeRecommendationEvents(),
      makeQueue(),
    )

    await consumer.process({ name: 'something-else', data: {} } as Job)

    expect(events.removeExpired).not.toHaveBeenCalled()
    expect(Logger.prototype.warn).toHaveBeenCalledTimes(1)
  })
})
