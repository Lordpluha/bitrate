import type { AppConfig } from '@common/config'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { GENRE_DETECTION_INTERVAL_MS, GenreDetectionPoller } from './genre-detection.poller'
import type { GenreDetectionService } from './genre-detection.service'

describe('GenreDetectionPoller', () => {
  const detectNext = jest.fn<GenreDetectionService['detectNext']>()
  const start = (enabled: boolean) => {
    const config = new ConfigService<AppConfig, true>({ GENRE_DETECTION_ENABLED: enabled })
    const poller = new GenreDetectionPoller({ detectNext } as never, config)
    poller.onApplicationBootstrap()
    return poller
  }

  beforeEach(() => {
    jest.useFakeTimers()
    detectNext.mockReset().mockResolvedValue(false)
  })

  afterEach(() => {
    jest.useRealTimers()
    jest.restoreAllMocks()
  })

  it('does nothing while detection is switched off', async () => {
    start(false)
    await jest.advanceTimersByTimeAsync(GENRE_DETECTION_INTERVAL_MS * 2)
    expect(detectNext).not.toHaveBeenCalled()
  })

  it('works through waiting recordings at once, then pauses', async () => {
    detectNext.mockResolvedValueOnce(true).mockResolvedValueOnce(true)
    start(true)
    await jest.advanceTimersByTimeAsync(10)
    expect(detectNext).toHaveBeenCalledTimes(3)
    await jest.advanceTimersByTimeAsync(GENRE_DETECTION_INTERVAL_MS - 20)
    expect(detectNext).toHaveBeenCalledTimes(3)
    await jest.advanceTimersByTimeAsync(20)
    expect(detectNext).toHaveBeenCalledTimes(4)
  })

  it('keeps polling after the database failed', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockReturnValue()
    detectNext.mockRejectedValueOnce(new Error('db down'))
    start(true)
    await jest.advanceTimersByTimeAsync(GENRE_DETECTION_INTERVAL_MS + 10)
    expect(warn).toHaveBeenCalledWith('Looking for recordings to listen to failed: Error: db down')
    expect(detectNext).toHaveBeenCalledTimes(2)
  })

  it('stops on shutdown, also while a recording is being handled', async () => {
    let finish: (found: boolean) => void = () => undefined
    detectNext.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve
      }),
    )
    const busy = start(true)
    await jest.advanceTimersByTimeAsync(1)
    busy.onApplicationShutdown()
    finish(true)
    start(true).onApplicationShutdown()
    await jest.advanceTimersByTimeAsync(GENRE_DETECTION_INTERVAL_MS * 2)
    expect(detectNext).toHaveBeenCalledTimes(1)
  })
})
