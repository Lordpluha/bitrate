import { describe, expect, it } from 'vitest'
import { moderationReport as report } from '@testing/moderation'
import { canAdvanceTo, isReportClosed } from './report'

describe('canAdvanceTo', () => {
  it('refuses the status the report already holds', () => {
    expect(canAdvanceTo({ report: report({ status: 'REVIEWING' }), status: 'REVIEWING' })).toBe(
      false,
    )
  })

  it('allows an operator to correct an earlier call', () => {
    expect(canAdvanceTo({ report: report({ status: 'REJECTED' }), status: 'RESOLVED' })).toBe(true)
  })
})

describe('isReportClosed', () => {
  it('counts both terminal statuses', () => {
    expect(isReportClosed(report({ status: 'RESOLVED' }))).toBe(true)
    expect(isReportClosed(report({ status: 'REJECTED' }))).toBe(true)
  })

  it('leaves an open or in-review report out', () => {
    expect(isReportClosed(report({ status: 'OPEN' }))).toBe(false)
    expect(isReportClosed(report({ status: 'REVIEWING' }))).toBe(false)
  })
})
