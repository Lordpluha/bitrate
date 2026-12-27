import type { ApiSchemas } from '@bitrate/contracts/admin'
import * as z from 'zod'
import { contractEnum } from '../http/contract-union'

/**
 * The permission union as the API declares it. The domain declares its own `Permission`; the
 * mapper joins them through an exhaustive record, so a permission the API adds later is a
 * compile error here rather than a `parse` failure in front of an operator.
 */
export type WirePermission = ApiSchemas['StaffEntity']['permissions'][number]

const wirePermissionDto = contractEnum<WirePermission>()([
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

type ContractStaff = Pick<
  ApiSchemas['StaffEntity'],
  'id' | 'email' | 'username' | 'roleId' | 'role' | 'permissions'
>

export const staffDto = z.object({
  id: z.uuid(),
  email: z.email(),
  username: z.string(),
  roleId: z.string(),
  role: z.string(),
  permissions: z.array(wirePermissionDto),
}) satisfies z.ZodType<ContractStaff>

export type StaffDto = z.infer<typeof staffDto>

/** The request body, so the contract's `AdminLoginDto` stays the shape that goes over the wire. */
export const signInBodyDto = z.object({
  email: z.string(),
  password: z.string(),
}) satisfies z.ZodType<ApiSchemas['AdminLoginDto']>
