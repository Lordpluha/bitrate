import { describe, expect, it } from 'vitest'
import { type Permission, PERMISSIONS, PROTECTED_PERMISSIONS } from './permission'

/** Spelled out so a permission dropped, blanked or added by accident fails here by name. */
const EXPECTED_PERMISSIONS: readonly Permission[] = [
  'reports:read',
  'reports:advance',
  'reports:export',
  'artists:read',
  'artists:verify',
  'artists:delete',
  'artists:restore',
  'artists:revoke-sessions',
  'artists:export',
  'artists:promotion',
  'tracks:read',
  'tracks:reprocess',
  'tracks:delete',
  'tracks:restore',
  'tracks:export',
  'users:read',
  'users:delete',
  'users:restore',
  'users:purge',
  'users:revoke-sessions',
  'users:export',
  'audit:read',
  'staff:read',
  'staff:write',
  'roles:read',
  'roles:write',
  'overview:read',
  'genres:read',
  'genres:write',
  'genres:delete',
  'albums:read',
  'albums:delete',
  'albums:restore',
  'playlists:read',
  'playlists:hide',
  'playlists:delete',
  'playlists:restore',
  'releases:read',
  'releases:review',
  'support:read',
  'support:reply',
]

describe('PERMISSIONS', () => {
  it('lists every grantable permission exactly once', () => {
    expect(new Set(PERMISSIONS).size).toBe(PERMISSIONS.length)
    expect([...PERMISSIONS].sort()).toEqual([...EXPECTED_PERMISSIONS].sort())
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
