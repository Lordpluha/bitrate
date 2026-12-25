import { describe, expect, it } from 'vitest'
import {
  LISTENING_PERIODS,
  LISTENING_PREVIEWS,
  listeningPath,
  SOUND_CURVE,
} from './listeningPreview'

function dailyTotal(period: (typeof LISTENING_PERIODS)[number]) {
  return LISTENING_PREVIEWS[period].daily.reduce(
    (sum, day) => sum + day.plays,
    0,
  )
}

describe('LISTENING_PREVIEWS', () => {
  it('totals track plays for each period', () => {
    expect(LISTENING_PREVIEWS[7].plays).toBe(4280)
    expect(LISTENING_PREVIEWS[28].plays).toBe(18420)
    expect(LISTENING_PREVIEWS[90].plays).toBe(69800)
  })

  it('orders tracks by plays, most played first', () => {
    expect(LISTENING_PREVIEWS[90].tracks.map((track) => track.plays)).toEqual([
      26800, 22400, 20600,
    ])
  })

  it.each(LISTENING_PERIODS)(
    'has one daily point per day for %i days',
    (period) => {
      expect(LISTENING_PREVIEWS[period].daily).toHaveLength(period)
    },
  )

  it.each(LISTENING_PERIODS)(
    'splits the %i-day plays exactly across the days',
    (period) => {
      expect(dailyTotal(period)).toBe(LISTENING_PREVIEWS[period].plays)
    },
  )

  it('distributes the week by its weights', () => {
    expect(LISTENING_PREVIEWS[7].daily.map((day) => day.plays)).toEqual([
      410, 560, 490, 680, 620, 840, 680,
    ])
  })

  it('distributes the month proportionally to its weights', () => {
    const { daily } = LISTENING_PREVIEWS[28]
    expect(daily[0].plays).toBe(261)
    expect(daily[15].plays).toBe(762)
    expect(daily[27].plays).toBe(1104)
  })

  it('builds the quarter from the repeated, rising month pattern', () => {
    const { daily } = LISTENING_PREVIEWS[90]
    expect(daily[0].plays).toBe(301)
    expect(daily[15].plays).toBe(792)
    expect(daily[29].plays).toBe(401)
    expect(daily[45].plays).toBe(930)
  })

  it('puts the rounding remainder on the last day', () => {
    expect(LISTENING_PREVIEWS[90].daily[89].plays).toBe(808)
  })

  it('dates the days as ISO dates ending on the last day', () => {
    expect(LISTENING_PREVIEWS[7].daily.map((day) => day.date)).toEqual([
      '2026-10-31',
      '2026-11-01',
      '2026-11-02',
      '2026-11-03',
      '2026-11-04',
      '2026-11-05',
      '2026-11-06',
    ])
    expect(LISTENING_PREVIEWS[28].daily[0].date).toBe('2026-10-10')
    expect(LISTENING_PREVIEWS[90].daily[0].date).toBe('2026-08-09')
    expect(LISTENING_PREVIEWS[90].daily[89].date).toBe('2026-11-06')
  })

  it('rounds the ceiling up to the next hundred above the busiest day', () => {
    expect(LISTENING_PREVIEWS[7].ceiling).toBe(900)
    expect(LISTENING_PREVIEWS[28].ceiling).toBe(1300)
    expect(LISTENING_PREVIEWS[90].ceiling).toBe(1500)
  })

  it.each(LISTENING_PERIODS)(
    'samples the %i-day curve as 91 inverted, ceiling-relative points',
    (period) => {
      const { curve, daily, ceiling } = LISTENING_PREVIEWS[period]
      expect(curve).toHaveLength(91)
      expect(curve[0]).toBeCloseTo(1 - daily[0].plays / ceiling, 10)
      expect(curve[90]).toBeCloseTo(1 - daily[period - 1].plays / ceiling, 10)
    },
  )

  it('keeps the week curve within the chart', () => {
    const { curve } = LISTENING_PREVIEWS[7]
    expect(curve[0]).toBeCloseTo(1 - 410 / 900, 10)
    expect(curve[90]).toBeCloseTo(1 - 680 / 900, 10)
  })

  it('reports listeners for the period', () => {
    expect(LISTENING_PREVIEWS[28].listeners).toBe(5210)
    expect(LISTENING_PREVIEWS[28].period).toBe(28)
  })
})

describe('SOUND_CURVE', () => {
  it('has 91 points', () => {
    expect(SOUND_CURVE).toHaveLength(91)
  })

  it('oscillates around the middle with a tapered envelope', () => {
    expect(SOUND_CURVE[0]).toBe(0.5)
    expect(SOUND_CURVE[1]).toBe(0.5105)
    expect(SOUND_CURVE[10]).toBe(0.5212)
    expect(SOUND_CURVE[45]).toBe(0.6779)
    expect(SOUND_CURVE[90]).toBe(0.5)
  })
})

describe('listeningPath', () => {
  it('spreads the curve over 600 wide and 220 tall', () => {
    expect(listeningPath([0.5, 0.5, 0.5])).toBe(
      'M0,110 C100,110 200,110 300,110 C400,110 500,110 600,110',
    )
  })

  it('scales values to the chart height', () => {
    expect(listeningPath([0, 1])).toBe(
      'M0,0 C200,73.33333333333333 400,146.66666666666669 600,220',
    )
  })
})
