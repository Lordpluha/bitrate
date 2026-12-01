import { describe, expect, it } from 'vitest'
import { groupByDay } from './groupByDay'

const NOW = new Date(2026, 11, 1, 10, 0)

const entry = (id: string, listenedAt: Date) => ({ id, listenedAt: listenedAt.toISOString() })

describe('groupByDay', () => {
  it('labels today and yesterday, and dates older days', () => {
    const groups = groupByDay(
      [
        entry('a', new Date(2026, 11, 1, 9, 30)),
        entry('b', new Date(2026, 11, 1, 0, 5)),
        entry('c', new Date(2026, 10, 30, 23, 59)),
        entry('d', new Date(2026, 9, 6, 12, 0)),
      ],
      NOW,
    )

    expect(groups.map(({ day, entries }) => [day, entries.map(({ id }) => id)])).toEqual([
      ['today', ['a', 'b']],
      ['yesterday', ['c']],
      [new Date(2026, 9, 6).getTime(), ['d']],
    ])
  })

  it('keeps entries in the order given, newest first', () => {
    const groups = groupByDay(
      [entry('x', new Date(2026, 11, 1, 8)), entry('y', new Date(2026, 11, 1, 7))],
      NOW,
    )
    expect(groups[0]?.entries.map(({ id }) => id)).toEqual(['x', 'y'])
  })

  it('returns no groups for no entries', () => {
    expect(groupByDay([], NOW)).toEqual([])
  })
})
