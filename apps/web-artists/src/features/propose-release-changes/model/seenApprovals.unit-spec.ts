import { afterEach, describe, expect, it, vi } from 'vitest'
import { readSeenApproval, rememberSeenApproval } from './seenApprovals'

afterEach(() => {
  vi.restoreAllMocks()
  window.localStorage.clear()
})

describe('seen release-change approvals', () => {
  it('reads back the approval time remembered for a release', () => {
    rememberSeenApproval('release-1', '2026-12-01T10:00:00.000Z')

    expect(readSeenApproval('release-1')).toBe(
      Date.parse('2026-12-01T10:00:00.000Z'),
    )
  })

  it('keeps each release apart', () => {
    rememberSeenApproval('release-1', '2026-12-01T10:00:00.000Z')

    expect(readSeenApproval('release-2')).toBeNull()
  })

  it('reports nothing seen when nothing or an unreadable time is stored', () => {
    expect(readSeenApproval('release-1')).toBeNull()

    rememberSeenApproval('release-1', 'not a date')

    expect(readSeenApproval('release-1')).toBeNull()
  })

  it('treats blocked storage as nothing seen', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(readSeenApproval('release-1')).toBeNull()
  })

  it('ignores storage that refuses to save', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })

    expect(() =>
      rememberSeenApproval('release-1', '2026-12-01T10:00:00.000Z'),
    ).not.toThrow()
  })
})
