import { describe, expect, it } from 'vitest'
import type { User } from './user'
import { canDeactivateUser, canRestoreUser, canRevokeUserSessions } from './user-policy'

function user(overrides: Partial<User> = {}): User {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    username: 'listener',
    email: 'listener@example.com',
    emailVerifiedAt: null,
    createdAt: new Date('2026-09-01T00:00:00.000Z'),
    deactivatedAt: null,
    ...overrides,
  }
}

const ACTIVE = user()
const DEACTIVATED = user({ deactivatedAt: new Date('2026-09-10T00:00:00.000Z') })

describe('canDeactivateUser', () => {
  it('allows an active user', () => {
    expect(canDeactivateUser(ACTIVE)).toEqual({ allowed: true })
  })

  it('refuses a deactivated user, naming them', () => {
    expect(canDeactivateUser(DEACTIVATED)).toEqual({
      allowed: false,
      reason: 'listener is already deactivated.',
    })
  })
})

describe('canRestoreUser', () => {
  it('allows a deactivated user', () => {
    expect(canRestoreUser(DEACTIVATED)).toEqual({ allowed: true })
  })

  it('refuses an active user, naming them', () => {
    expect(canRestoreUser(ACTIVE)).toEqual({
      allowed: false,
      reason: 'listener is not deactivated.',
    })
  })
})

describe('canRevokeUserSessions', () => {
  it('allows an active user', () => {
    expect(canRevokeUserSessions(ACTIVE)).toEqual({ allowed: true })
  })

  it('refuses a deactivated user, whose sessions are already gone', () => {
    expect(canRevokeUserSessions(DEACTIVATED)).toEqual({
      allowed: false,
      reason: 'listener is deactivated; sessions were already revoked.',
    })
  })
})
