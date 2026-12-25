import { describe, expect, it } from 'vitest'
import { frontStateFrom, overallState, serviceStateFrom } from './serviceStatus'

const ok = { isPending: false, isSuccess: true, error: null }

describe('serviceStateFrom while a retry is in flight', () => {
  it('stays unreachable when the last attempt failed to connect', () => {
    expect(
      serviceStateFrom({
        isPending: true,
        isSuccess: false,
        error: new TypeError('Failed to fetch'),
      }),
    ).toBe('unreachable')
  })

  it('stays degraded when the last answer was not ready', () => {
    expect(
      serviceStateFrom({
        isPending: true,
        isSuccess: false,
        error: { status: 'error' },
      }),
    ).toBe('degraded')
  })

  it('is checking when nothing is pending and no answer or error exists', () => {
    expect(
      serviceStateFrom({ isPending: false, isSuccess: false, error: null }),
    ).toBe('checking')
  })
})

describe('frontStateFrom without a health report', () => {
  it('reports the web player operational from the route answering alone', () => {
    expect(frontStateFrom({ result: ok, report: undefined, id: 'web' })).toBe(
      'operational',
    )
  })

  it('keeps checking the artist portal until the report arrives', () => {
    expect(
      frontStateFrom({ result: ok, report: undefined, id: 'artists' }),
    ).toBe('checking')
  })
})

describe('overallState with every service failing', () => {
  it('is degraded, not unreachable, when the failures are answers', () => {
    expect(overallState(['degraded', 'degraded'])).toBe('degraded')
  })

  it('is degraded when only some of the failures are unreachable', () => {
    expect(overallState(['degraded', 'unreachable'])).toBe('degraded')
  })
})
