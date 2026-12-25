import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.useRealTimers()
  vi.resetModules()
})

describe('PREMIERE_AT', () => {
  it('schedules the premiere seven days and five hours from now', async () => {
    const now = Date.UTC(2026, 0, 1, 12, 0, 0)
    vi.useFakeTimers()
    vi.setSystemTime(now)
    vi.resetModules()

    const { PREMIERE_AT } = await import('./studioPreview')

    expect(PREMIERE_AT).toBe('2026-01-08T17:00:00.000Z')
  })
})
