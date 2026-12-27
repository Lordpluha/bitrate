import { coveringTuple } from '@domain/shared'

/**
 * Declared here rather than imported from `@bitrate/contracts`, so this layer depends on nothing
 * generated. The binding is not lost: `infrastructure/staff` maps the contract's union onto this
 * one through an exhaustive record, so a permission the API grows later is a compile error in the
 * mapper instead of an empty screen in front of an operator.
 */
export type Permission =
  | 'reports:read'
  | 'reports:advance'
  | 'reports:export'
  | 'artists:read'
  | 'artists:verify'
  | 'artists:delete'
  | 'artists:restore'
  | 'artists:revoke-sessions'
  | 'artists:export'
  | 'artists:promotion'
  | 'tracks:read'
  | 'tracks:reprocess'
  | 'tracks:delete'
  | 'tracks:restore'
  | 'tracks:export'
  | 'users:read'
  | 'users:delete'
  | 'users:restore'
  | 'users:purge'
  | 'users:revoke-sessions'
  | 'users:export'
  | 'audit:read'
  | 'staff:read'
  | 'staff:write'
  | 'roles:read'
  | 'roles:write'
  | 'overview:read'
  | 'genres:read'
  | 'genres:write'
  | 'genres:delete'
  | 'albums:read'
  | 'albums:delete'
  | 'albums:restore'
  | 'playlists:read'
  | 'playlists:hide'
  | 'playlists:delete'
  | 'playlists:restore'
  | 'releases:read'
  | 'releases:review'
  | 'support:read'
  | 'support:reply'

/** Every permission the API can grant, stated once so a missing member is a compile error. */
export const PERMISSIONS = coveringTuple<Permission>()([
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
])

/**
 * The permissions that govern access to staff and role management. Kept separate so a future
 * staff/roles screen can gate itself without re-deriving this set from the full catalogue.
 */
export const PROTECTED_PERMISSIONS = coveringTuple<
  Extract<Permission, 'staff:read' | 'staff:write' | 'roles:read' | 'roles:write'>
>()(['staff:read', 'staff:write', 'roles:read', 'roles:write'])
