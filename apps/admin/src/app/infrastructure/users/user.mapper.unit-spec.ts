import { describe, expect, it } from 'vitest'
import type { UserDto } from './user.dto'
import { toUser } from './user.mapper'

const dto: UserDto = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  username: 'listener',
  email: 'listener@example.com',
  emailVerifiedAt: null,
  createdAt: '2026-09-01T09:59:00.000Z',
  deletedAt: null,
}

describe('toUser', () => {
  it('keeps an unverified email and an active account as null, not epoch Dates', () => {
    const user = toUser(dto)

    expect(user.emailVerifiedAt).toBeNull()
    expect(user.deactivatedAt).toBeNull()
  })

  it('turns a verification timestamp into the matching Date', () => {
    const user = toUser({ ...dto, emailVerifiedAt: '2026-09-02T10:00:00.000Z' })

    expect(user.emailVerifiedAt).toBeInstanceOf(Date)
    expect(user.emailVerifiedAt?.toISOString()).toBe('2026-09-02T10:00:00.000Z')
  })

  it("exposes the API's deletedAt as a deactivation Date", () => {
    const user = toUser({ ...dto, deletedAt: '2026-09-10T08:00:00.000Z' })

    expect(user.deactivatedAt).toBeInstanceOf(Date)
    expect(user.deactivatedAt?.toISOString()).toBe('2026-09-10T08:00:00.000Z')
    expect(user).not.toHaveProperty('deletedAt')
  })
})
