import { ApiRequestError } from '@/lib/api/api-request-error'

import { createListenRecorder } from './listen-recorder'

const flush = () => new Promise((resolve) => setImmediate(resolve))

const PAUSE_MS = 30_000

/** Ticks progress once per pause for `ticks` pauses and returns how often the play was recorded. */
async function attemptsFor(error: unknown, ticks = 2): Promise<number> {
  let now = 0
  const record = jest.fn().mockRejectedValue(error)
  const recorder = createListenRecorder({ record, now: () => now })
  for (let tick = 0; tick < ticks; tick++) {
    recorder.onProgress({ trackId: 't1', positionSec: 20 + tick })
    await flush()
    now += PAUSE_MS
  }
  return record.mock.calls.length
}

describe('createListenRecorder retries', () => {
  it('records a track at exactly the 15-second threshold', async () => {
    const record = jest.fn().mockResolvedValue(undefined)
    createListenRecorder({ record, now: () => 0 }).onProgress({ trackId: 't1', positionSec: 15 })
    await flush()
    expect(record).toHaveBeenCalledWith('t1')
  })

  it('stops after three transient failures', async () => {
    expect(await attemptsFor(new TypeError('offline'), 5)).toBe(3)
  })

  it.each([400, 403, 404, 499])('gives up at once on a %i', async (status) => {
    expect(await attemptsFor(new ApiRequestError('refused', status))).toBe(1)
  })

  it.each([302, 408, 429, 500, 503])('retries a %i', async (status) => {
    expect(await attemptsFor(new ApiRequestError('failed', status))).toBe(2)
  })

  it('retries a non-API error even if it carries a client status', async () => {
    const error = Object.assign(new Error('odd'), { status: 404 })
    expect(await attemptsFor(error)).toBe(2)
  })
})
