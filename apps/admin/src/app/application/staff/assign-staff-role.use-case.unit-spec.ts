import { TestBed } from '@angular/core/testing'
import {
  type AssignStaffRoleInput,
  type CreateStaffInput,
  type ListStaffQuery,
  type StaffMember,
  StaffRepository,
  type UpdateStaffPermissionsInput,
} from '@domain/staff'
import type { Page } from '@domain/shared'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AssignStaffRoleUseCase } from './assign-staff-role.use-case'

const assignRole = vi.fn<(input: AssignStaffRoleInput) => Promise<StaffMember>>()

class StubStaffRepository extends StaffRepository {
  override list(_query: ListStaffQuery): Promise<Page<StaffMember>> {
    throw new Error('not used')
  }

  override get(_id: string): Promise<StaffMember> {
    throw new Error('not used')
  }

  override create(_input: CreateStaffInput): Promise<StaffMember> {
    throw new Error('not used')
  }

  override assignRole(input: AssignStaffRoleInput): Promise<StaffMember> {
    return assignRole(input)
  }

  override updatePermissions(_input: UpdateStaffPermissionsInput): Promise<StaffMember> {
    throw new Error('not used')
  }

  override deactivate(_id: string): Promise<StaffMember> {
    throw new Error('not used')
  }
}

const MEMBER: StaffMember = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  email: 'ops@bitrate.me',
  username: 'ops',
  role: {
    id: 'c1b1d2e3-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
    name: 'MODERATOR',
    permissions: ['reports:read'],
  },
  permissions: ['reports:read'],
  deactivatedAt: null,
  createdAt: new Date('2026-09-01T00:00:00.000Z'),
}

describe('AssignStaffRoleUseCase', () => {
  beforeEach(() => {
    assignRole.mockReset()
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: StaffRepository, useClass: StubStaffRepository }],
    })
  })

  it('assigns the role and returns the updated operator', async () => {
    const input: AssignStaffRoleInput = { id: MEMBER.id, roleId: MEMBER.role.id }
    assignRole.mockResolvedValue(MEMBER)

    expect(await TestBed.inject(AssignStaffRoleUseCase).execute(input)).toBe(MEMBER)
    expect(assignRole).toHaveBeenCalledWith(input)
  })
})
