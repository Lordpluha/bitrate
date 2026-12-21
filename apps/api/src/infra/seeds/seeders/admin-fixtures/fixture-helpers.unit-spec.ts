import { describe, expect, it } from '@jest/globals'
import { resolveDeletedAtForUpdate } from './fixture-helpers'

const MANUAL = new Date('2026-01-02T00:00:00.000Z')
const FIXTURE = new Date('2025-06-01T00:00:00.000Z')

describe('resolveDeletedAtForUpdate', () => {
  it('leaves a manual deactivation untouched when the fixture wants the row active', () => {
    expect(resolveDeletedAtForUpdate(MANUAL, null)).toBeUndefined()
  })

  it('omits deletedAt for an active fixture on an active row', () => {
    expect(resolveDeletedAtForUpdate(null, null)).toBeUndefined()
  })

  it('keeps the existing timestamp of a row the seeder already deactivated', () => {
    expect(resolveDeletedAtForUpdate(MANUAL, FIXTURE)).toBe(MANUAL)
  })

  it('stamps the fixture timestamp on a row that is still active', () => {
    expect(resolveDeletedAtForUpdate(null, FIXTURE)).toBe(FIXTURE)
  })
})
