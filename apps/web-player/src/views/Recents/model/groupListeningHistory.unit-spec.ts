import type { ListeningHistoryEntry } from '@entities/History'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { groupListeningHistory } from './groupListeningHistory'

const labels = { today: 'Today', yesterday: 'Yesterday' }

/** A local calendar time in March 2026, so the grouping does not depend on the time zone. */
const march = (day: number, hour = 12) =>
  new Date(2026, 2, day, hour).toISOString()

const entry = (id: string, listenedAt: string): ListeningHistoryEntry => ({
  id,
  listenedAt,
  track: {
    artistId: 'artist-1',
    cover: 'cover.jpg',
    duration: 120,
    id: `track-${id}`,
    title: id,
  },
  trackId: `track-${id}`,
})

describe('groupListeningHistory', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 2, 10, 15))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('groups entries under today, yesterday and an earlier day', () => {
    const today = entry('today', march(10, 9))
    const yesterday = entry('yesterday', march(9, 23))
    const earlier = entry('earlier', march(1))

    expect(
      groupListeningHistory([today, yesterday, earlier], 'en-US', labels),
    ).toEqual({
      Today: [today],
      Yesterday: [yesterday],
      'Sun, Mar 1': [earlier],
    })
  })

  it('keeps entries of one day together in their original order', () => {
    const first = entry('first', march(10, 14))
    const second = entry('second', march(10, 8))
    const third = entry('third', march(9))

    expect(
      groupListeningHistory([first, second, third], 'en-US', labels),
    ).toEqual({ Today: [first, second], Yesterday: [third] })
  })

  it('formats earlier days in the given locale', () => {
    const earlier = entry('earlier', march(1))
    const [label] = Object.keys(
      groupListeningHistory([earlier], 'de-DE', labels),
    )

    expect(label).toBe(
      new Date(march(1)).toLocaleDateString('de-DE', {
        day: 'numeric',
        month: 'short',
        weekday: 'short',
      }),
    )
  })

  it('returns no groups for an empty history', () => {
    expect(groupListeningHistory([], 'en-US', labels)).toEqual({})
  })
})
