import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  scheduleDefaults,
  scheduleInstant,
  scheduleSchema,
} from './schedule.schema'

describe('schedule form', () => {
  it('offers a stored premiere as a date and an hours:minutes time', () => {
    expect(scheduleDefaults('2026-11-06T19:03:22.100Z')).toEqual({
      planned: true,
      date: '2026-11-06',
      time: '19:03',
    })
  })

  it('starts a new premiere at midnight UTC', () => {
    expect(scheduleDefaults(null)).toEqual({
      planned: false,
      date: '',
      time: '00:00',
    })
  })

  it('saves hours and minutes as a whole-minute UTC instant', () => {
    expect(
      scheduleInstant({ planned: true, date: '2026-11-05', time: '19:03' }),
    ).toBe('2026-11-05T19:03:00.000Z')
  })

  it('accepts hours and minutes alone', () => {
    expect(
      scheduleSchema.safeParse({
        planned: true,
        date: '2026-11-05',
        time: '19:03',
      }).success,
    ).toBe(true)
  })
})

const planned = { planned: true, date: '2026-11-05', time: '19:03' }

function problems(values: unknown) {
  const result = scheduleSchema.safeParse(values)
  return result.success
    ? []
    : result.error.issues.map(({ path, message }) => ({ path, message }))
}

describe('schedule validation', () => {
  it.each(['0001-01-01', '2026-02-28'])('accepts the date %s', (date) => {
    expect(problems({ ...planned, date })).toEqual([])
  })

  it.each(['0000-01-01', 'not-a-date', '2026-13-01'])(
    'rejects the date %s',
    (date) => {
      expect(problems({ ...planned, date })).toEqual([
        { path: ['date'], message: 'editRelease.dateInvalid' },
      ])
    },
  )

  it.each([
    '00:00',
    '19:59',
    '23:00',
    '19:03:59',
    '19:03:05.1',
    '19:03:05.123',
  ])('accepts the time %s', (time) => {
    expect(problems({ ...planned, time })).toEqual([])
  })

  it.each([
    'x19:03',
    '19:03x',
    '24:00',
    '19:60',
    '19:03:60',
    '19:03:5x',
    '19:03:05.',
    '19:03:05.1234',
  ])('rejects the time %s', (time) => {
    expect(problems({ ...planned, time })).toEqual([
      { path: ['time'], message: 'editRelease.timeInvalid' },
    ])
  })

  it('reports a bad date and a bad time together', () => {
    expect(problems({ planned: true, date: '', time: '' })).toEqual([
      { path: ['date'], message: 'editRelease.dateInvalid' },
      { path: ['time'], message: 'editRelease.timeInvalid' },
    ])
  })

  it('ignores the date and time of an unplanned release', () => {
    expect(problems({ planned: false, date: '', time: '' })).toEqual([])
  })

  it('requires the whole form shape', () => {
    expect(scheduleSchema.safeParse({}).success).toBe(false)
    expect(
      scheduleSchema.safeParse({ ...planned, planned: 'yes' }).success,
    ).toBe(false)
  })

  it('lets an enclosing form keep validating after a schedule problem', () => {
    const form = z.object({ schedule: scheduleSchema }).check((ctx) => {
      ctx.issues.push({
        code: 'custom',
        message: 'form',
        input: ctx.value,
      })
    })
    const result = form.safeParse({ schedule: { ...planned, date: '' } })
    expect(result.error?.issues.map(({ message }) => message)).toEqual([
      'editRelease.dateInvalid',
      'form',
    ])
  })
})
