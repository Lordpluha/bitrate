import type { Permission } from '@domain/access'
import type { StaffMember, StaffMemberRole, StaffSortField } from '@domain/staff'
import type {
  StaffMemberDto,
  StaffMemberRoleDto,
  StaffMemberWirePermission,
  WireStaffSortField,
} from './staff-member.dto'

/** See `staff.mapper.ts` — a permission the API grows later is a compile error at this record. */
const TO_DOMAIN_PERMISSION = {
  'reports:read': 'reports:read',
  'reports:advance': 'reports:advance',
  'reports:export': 'reports:export',
  'artists:read': 'artists:read',
  'artists:verify': 'artists:verify',
  'artists:delete': 'artists:delete',
  'artists:restore': 'artists:restore',
  'artists:revoke-sessions': 'artists:revoke-sessions',
  'artists:export': 'artists:export',
  'artists:promotion': 'artists:promotion',
  'tracks:read': 'tracks:read',
  'tracks:reprocess': 'tracks:reprocess',
  'tracks:delete': 'tracks:delete',
  'tracks:restore': 'tracks:restore',
  'tracks:export': 'tracks:export',
  'users:read': 'users:read',
  'users:delete': 'users:delete',
  'users:restore': 'users:restore',
  'users:purge': 'users:purge',
  'users:revoke-sessions': 'users:revoke-sessions',
  'users:export': 'users:export',
  'audit:read': 'audit:read',
  'staff:read': 'staff:read',
  'staff:write': 'staff:write',
  'roles:read': 'roles:read',
  'roles:write': 'roles:write',
  'overview:read': 'overview:read',
  'genres:read': 'genres:read',
  'genres:write': 'genres:write',
  'genres:delete': 'genres:delete',
  'albums:read': 'albums:read',
  'albums:delete': 'albums:delete',
  'albums:restore': 'albums:restore',
  'playlists:read': 'playlists:read',
  'playlists:hide': 'playlists:hide',
  'playlists:delete': 'playlists:delete',
  'playlists:restore': 'playlists:restore',
  'releases:read': 'releases:read',
  'releases:review': 'releases:review',
  'support:read': 'support:read',
  'support:reply': 'support:reply',
} as const satisfies Record<StaffMemberWirePermission, Permission>

/** See `artist.mapper.ts`'s `TO_WIRE_SORT`. */
const TO_WIRE_SORT = {
  username: 'username',
  email: 'email',
  createdAt: 'createdAt',
} as const satisfies Record<StaffSortField, NonNullable<WireStaffSortField>>

export function toWireStaffSort(field: StaffSortField): NonNullable<WireStaffSortField> {
  return TO_WIRE_SORT[field]
}

function toStaffMemberRole(dto: StaffMemberRoleDto): StaffMemberRole {
  return {
    id: dto.id,
    name: dto.name,
    permissions: dto.permissions.map((permission) => TO_DOMAIN_PERMISSION[permission]),
  }
}

export function toStaffMember(dto: StaffMemberDto): StaffMember {
  return {
    id: dto.id,
    email: dto.email,
    username: dto.username,
    role: toStaffMemberRole(dto.role),
    permissions: dto.permissions.map((permission) => TO_DOMAIN_PERMISSION[permission]),
    deactivatedAt: dto.deletedAt ? new Date(dto.deletedAt) : null,
    createdAt: new Date(dto.createdAt),
  }
}
