import { describe, expect, it } from 'vitest'
import { role as sharedRole } from '@testing/role'
import { canDeleteRole, canEditRole, canRenameRole } from './role-policy'
import type { Role } from './role'

const role = (overrides: Partial<Role> = {}): Role =>
  sharedRole({ permissions: ['tracks:read'], ...overrides })

const BUILT_IN_ADMIN = role({ name: 'ADMIN', builtIn: true })
const BUILT_IN_MODERATOR = role({ name: 'MODERATOR', builtIn: true })

describe('canEditRole', () => {
  it('refuses the built-in ADMIN role, with a reason', () => {
    const decision = canEditRole(BUILT_IN_ADMIN)

    expect(decision.allowed).toBe(false)
    expect(decision).toMatchObject({ reason: expect.stringContaining('cannot be edited') })
  })

  it('allows the built-in MODERATOR role', () => {
    expect(canEditRole(BUILT_IN_MODERATOR).allowed).toBe(true)
  })

  it('allows a custom role', () => {
    expect(canEditRole(role()).allowed).toBe(true)
  })
})

describe('canRenameRole', () => {
  it('refuses any built-in role, with a reason', () => {
    expect(canRenameRole(BUILT_IN_ADMIN)).toMatchObject({
      allowed: false,
      reason: expect.any(String),
    })
    expect(canRenameRole(BUILT_IN_MODERATOR)).toMatchObject({
      allowed: false,
      reason: expect.any(String),
    })
  })

  it('allows a custom role', () => {
    expect(canRenameRole(role()).allowed).toBe(true)
  })
})

describe('canDeleteRole', () => {
  it('refuses a built-in role even with no holders, with a reason', () => {
    const decision = canDeleteRole(role({ ...BUILT_IN_ADMIN, holders: 0 }))

    expect(decision).toMatchObject({ allowed: false, reason: expect.stringContaining('Built-in') })
  })

  it('refuses a custom role still in use, naming the holder count', () => {
    const decision = canDeleteRole(role({ holders: 3 }))

    expect(decision).toEqual({
      allowed: false,
      reason: expect.stringMatching(/^3 active operators /),
    })
  })

  it('uses the singular noun when exactly one operator holds the role', () => {
    expect(canDeleteRole(role({ holders: 1 }))).toEqual({
      allowed: false,
      reason: expect.stringMatching(/^1 active operator /),
    })
  })

  it('allows a custom role with no holders', () => {
    expect(canDeleteRole(role({ holders: 0 })).allowed).toBe(true)
  })
})
