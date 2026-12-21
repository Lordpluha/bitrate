import { describe, expect, it } from '@jest/globals'
import { auditLogListWhere } from './audit-log-list.where'

describe('auditLogListWhere', () => {
  it('bounds createdAt from below when only a start date is given', () => {
    const from = new Date('2026-01-01T00:00:00Z')

    expect(auditLogListWhere({ from })).toEqual({ createdAt: { gte: from } })
  })

  it('bounds createdAt from above when only an end date is given', () => {
    const to = new Date('2026-02-01T00:00:00Z')

    expect(auditLogListWhere({ to })).toEqual({ createdAt: { lte: to } })
  })
})
