import { describe, expect, it } from '@jest/globals'
import { AUDIT_RETENTION_EVERY_MS } from './audit-retention.queue'

describe('audit-retention queue', () => {
  it('purges once a day', () => {
    expect(AUDIT_RETENTION_EVERY_MS).toBe(86_400_000)
  })
})
