import { describe, expect, it } from 'vitest'
import { processingAttempt as attempt } from '@testing/track'
import { hasDiagnostics, isAttemptRunningTooLong } from './processing-attempt'
import { STUCK_AFTER_MS } from './track'

describe('hasDiagnostics', () => {
  it('is false for a clean success with nothing to show', () => {
    expect(hasDiagnostics(attempt())).toBe(false)
  })

  it('is true when a command summary is present', () => {
    expect(hasDiagnostics(attempt({ commandSummary: 'ffmpeg -i in.wav out.opus' }))).toBe(true)
  })

  it('is true when only a stderr tail is present', () => {
    expect(hasDiagnostics(attempt({ stderrTail: 'Invalid data found' }))).toBe(true)
  })

  it('is true when only an error stack is present', () => {
    expect(hasDiagnostics(attempt({ errorStack: 'Error: boom\n    at encode' }))).toBe(true)
  })

  it('is true when only an error message is present', () => {
    expect(hasDiagnostics(attempt({ errorMessage: 'exit code 1' }))).toBe(true)
  })
})

describe('isAttemptRunningTooLong', () => {
  const now = new Date('2026-09-01T11:00:00.000Z')

  it('is false for a non-RUNNING attempt regardless of age', () => {
    const old = attempt({ status: 'FAILED', startedAt: new Date('2026-09-01T00:00:00.000Z') })

    expect(isAttemptRunningTooLong({ attempt: old, now })).toBe(false)
  })

  it('is false for a RUNNING attempt well within the threshold', () => {
    const recent = attempt({ status: 'RUNNING', startedAt: new Date('2026-09-01T10:55:00.000Z') })

    expect(isAttemptRunningTooLong({ attempt: recent, now })).toBe(false)
  })

  it('is false for a RUNNING attempt exactly at the threshold', () => {
    const edge = attempt({
      status: 'RUNNING',
      startedAt: new Date(now.getTime() - STUCK_AFTER_MS),
    })

    expect(isAttemptRunningTooLong({ attempt: edge, now })).toBe(false)
  })

  it('is true for a RUNNING attempt started more than 30 minutes ago', () => {
    const stuck = attempt({ status: 'RUNNING', startedAt: new Date('2026-09-01T10:00:00.000Z') })

    expect(isAttemptRunningTooLong({ attempt: stuck, now })).toBe(true)
  })
})
