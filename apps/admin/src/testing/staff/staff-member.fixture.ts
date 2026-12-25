import type { StaffMember } from '@domain/staff'

/** An active moderator whose own permissions match the role's. */
export function staffMember(overrides: Partial<StaffMember> = {}): StaffMember {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    email: 'ops@bitrate.me',
    username: 'ops',
    role: { id: 'role-id', name: 'MODERATOR', permissions: ['reports:read'] },
    permissions: ['reports:read'],
    deactivatedAt: null,
    createdAt: new Date('2026-09-01T00:00:00.000Z'),
    ...overrides,
  }
}
