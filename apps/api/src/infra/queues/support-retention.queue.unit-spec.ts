import { describe, expect, it } from '@jest/globals'
import { SUPPORT_RETENTION_EVERY_MS } from './support-retention.queue'

describe('support-retention queue', () => {
  it('sweeps every six hours', () => {
    expect(SUPPORT_RETENTION_EVERY_MS).toBe(21_600_000)
  })
})
