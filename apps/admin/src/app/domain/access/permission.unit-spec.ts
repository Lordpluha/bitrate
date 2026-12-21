import { describe, expect, it } from 'vitest'
import { PERMISSIONS, PROTECTED_PERMISSIONS } from './permission'

describe('PERMISSIONS', () => {
  it('lists every grantable permission exactly once', () => {
    expect(PERMISSIONS).toHaveLength(40)
    expect(new Set(PERMISSIONS).size).toBe(PERMISSIONS.length)
    expect(PERMISSIONS).toEqual(
      expect.arrayContaining(['reports:read', 'users:purge', 'support:reply']),
    )
  })
})

describe('PROTECTED_PERMISSIONS', () => {
  it('holds exactly the staff and role management permissions', () => {
    expect([...PROTECTED_PERMISSIONS].sort()).toEqual([
      'roles:read',
      'roles:write',
      'staff:read',
      'staff:write',
    ])
  })

  it('is a subset of the full catalogue', () => {
    expect(PERMISSIONS).toEqual(expect.arrayContaining([...PROTECTED_PERMISSIONS]))
  })
})
