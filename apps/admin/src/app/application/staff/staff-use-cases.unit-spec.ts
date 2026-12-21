import { TestBed } from '@angular/core/testing'
import { ActionNotAllowedError, DEFAULT_PAGE_SIZE, type Page } from '@domain/shared'
import {
  type AssignStaffRoleInput,
  type CreateStaffInput,
  type ListStaffQuery,
  type StaffMember,
  StaffRepository,
  type UpdateStaffPermissionsInput,
} from '@domain/staff'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CreateStaffUseCase } from './create-staff.use-case'
import { DeactivateStaffUseCase } from './deactivate-staff.use-case'
import { GetStaffUseCase } from './get-staff.use-case'
import { ListStaffUseCase } from './list-staff.use-case'
import { UpdateStaffPermissionsUseCase } from './update-staff-permissions.use-case'

const list = vi.fn<(query: ListStaffQuery) => Promise<Page<StaffMember>>>()
const get = vi.fn<(id: string) => Promise<StaffMember>>()
const create = vi.fn<(input: CreateStaffInput) => Promise<StaffMember>>()
const updatePermissions = vi.fn<(input: UpdateStaffPermissionsInput) => Promise<StaffMember>>()
const deactivate = vi.fn<(id: string) => Promise<StaffMember>>()

class StubStaffRepository extends StaffRepository {
  override list(query: ListStaffQuery): Promise<Page<StaffMember>> {
    return list(query)
  }

  override get(id: string): Promise<StaffMember> {
    return get(id)
  }

  override create(input: CreateStaffInput): Promise<StaffMember> {
    return create(input)
  }

  override assignRole(_input: AssignStaffRoleInput): Promise<StaffMember> {
    throw new Error('not used')
  }

  override updatePermissions(input: UpdateStaffPermissionsInput): Promise<StaffMember> {
    return updatePermissions(input)
  }

  override deactivate(id: string): Promise<StaffMember> {
    return deactivate(id)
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

const PAGE: Page<StaffMember> = { items: [MEMBER], total: 1, page: 2, limit: DEFAULT_PAGE_SIZE }

describe('staff use cases', () => {
  beforeEach(() => {
    for (const mock of [list, get, create, updatePermissions, deactivate]) mock.mockReset()
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: StaffRepository, useClass: StubStaffRepository }],
    })
  })

  it('creates an operator and returns it', async () => {
    const input: CreateStaffInput = {
      email: MEMBER.email,
      username: MEMBER.username,
      password: 'correct horse battery',
      roleId: MEMBER.role.id,
    }
    create.mockResolvedValue(MEMBER)

    expect(await TestBed.inject(CreateStaffUseCase).execute(input)).toBe(MEMBER)
    expect(create).toHaveBeenCalledWith(input)
  })

  it('loads one operator by id', async () => {
    get.mockResolvedValue(MEMBER)

    expect(await TestBed.inject(GetStaffUseCase).execute(MEMBER.id)).toBe(MEMBER)
    expect(get).toHaveBeenCalledWith(MEMBER.id)
  })

  it('updates permissions and returns the updated operator', async () => {
    const input: UpdateStaffPermissionsInput = { id: MEMBER.id, permissions: ['reports:read'] }
    updatePermissions.mockResolvedValue(MEMBER)

    expect(await TestBed.inject(UpdateStaffPermissionsUseCase).execute(input)).toBe(MEMBER)
    expect(updatePermissions).toHaveBeenCalledWith(input)
  })

  it('lists one page of operators with the default size and an empty filter', async () => {
    list.mockResolvedValue(PAGE)

    expect(await TestBed.inject(ListStaffUseCase).execute({ page: 2 })).toBe(PAGE)
    expect(list).toHaveBeenCalledWith({ page: 2, limit: DEFAULT_PAGE_SIZE, filter: {} })
  })

  it('passes the chosen sort through to the list', async () => {
    list.mockResolvedValue(PAGE)
    const filter = { sort: { field: 'email' as const, direction: 'desc' as const } }

    await TestBed.inject(ListStaffUseCase).execute({ page: 1, filter })

    expect(list).toHaveBeenCalledWith({ page: 1, limit: DEFAULT_PAGE_SIZE, filter })
  })

  it('deactivates an active operator and returns the result', async () => {
    const gone: StaffMember = { ...MEMBER, deactivatedAt: new Date('2026-09-10T00:00:00.000Z') }
    deactivate.mockResolvedValue(gone)

    expect(await TestBed.inject(DeactivateStaffUseCase).execute(MEMBER)).toBe(gone)
    expect(deactivate).toHaveBeenCalledWith(MEMBER.id)
  })

  it('refuses to deactivate an operator who is already deactivated', async () => {
    const gone: StaffMember = { ...MEMBER, deactivatedAt: new Date('2026-09-10T00:00:00.000Z') }

    await expect(TestBed.inject(DeactivateStaffUseCase).execute(gone)).rejects.toThrow(
      new ActionNotAllowedError('ops is already deactivated.'),
    )
    expect(deactivate).not.toHaveBeenCalled()
  })
})
