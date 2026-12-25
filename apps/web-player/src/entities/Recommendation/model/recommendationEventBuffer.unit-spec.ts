import { describe, expect, it, vi } from 'vitest'
import {
  createEventBuffer,
  MAX_EVENTS_PER_BATCH,
} from './recommendationEventBuffer'

describe('createEventBuffer', () => {
  it('holds events until drained', () => {
    const send = vi.fn()
    const buffer = createEventBuffer<number>({ send })

    buffer.add({ event: 1 })
    buffer.add({ event: 2 })

    expect(send).not.toHaveBeenCalled()
    buffer.drain()
    expect(send).toHaveBeenCalledWith([1, 2])
    expect(buffer.size()).toBe(0)
  })

  it('sends a full batch as soon as it fills up', () => {
    const send = vi.fn()
    const buffer = createEventBuffer<number>({ send })

    for (let i = 0; i < MAX_EVENTS_PER_BATCH; i++) buffer.add({ event: i })

    expect(send).toHaveBeenCalledTimes(1)
    expect(send.mock.calls[0]?.[0]).toHaveLength(MAX_EVENTS_PER_BATCH)
  })

  it('sends nothing when drained empty, and each event only once', () => {
    const send = vi.fn()
    const buffer = createEventBuffer<number>({ send })

    buffer.drain()
    buffer.add({ event: 1 })
    buffer.drain()
    buffer.drain()

    expect(send.mock.calls).toEqual([[[1]]])
  })
})
