import { TestBed } from '@angular/core/testing'
import {
  type CreateRoleInput,
  type PermissionCatalogueEntry,
  type Role,
  RoleRepository,
  type UpdateRoleInput,
} from '@domain/role'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CreateRoleUseCase } from './create-role.use-case'
import { GetRoleUseCase } from './get-role.use-case'
import { ListPermissionCatalogueUseCase } from './list-permission-catalogue.use-case'
import { ListRolesUseCase } from './list-roles.use-case'
import { UpdateRoleUseCase } from './update-role.use-case'

const list = vi.fn<() => Promise<Role[]>>()
const get = vi.fn<(id: string) => Promise<Role>>()
const create = vi.fn<(input: CreateRoleInput) => Promise<Role>>()
const update = vi.fn<(input: UpdateRoleInput) => Promise<Role>>()
const listPermissionCatalogue = vi.fn<() => Promise<PermissionCatalogueEntry[]>>()

class StubRoleRepository extends RoleRepository {
  override list(): Promise<Role[]> {
    return list()
  }

  override get(id: string): Promise<Role> {
    return get(id)
  }

  override create(input: CreateRoleInput): Promise<Role> {
    return create(input)
  }

  override update(input: UpdateRoleInput): Promise<Role> {
    return update(input)
  }

  override delete(_id: string): Promise<void> {
    throw new Error('not used')
  }

  override listPermissionCatalogue(): Promise<PermissionCatalogueEntry[]> {
    return listPermissionCatalogue()
  }
}

const ROLE: Role = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  name: 'Catalog reviewer',
  description: null,
  builtIn: false,
  permissions: ['reports:read'],
  holders: 1,
  divergentHolders: 0,
  createdAt: new Date('2026-09-01T00:00:00.000Z'),
  updatedAt: new Date('2026-09-01T00:00:00.000Z'),
}

describe('role use cases', () => {
  beforeEach(() => {
    for (const mock of [list, get, create, update, listPermissionCatalogue]) mock.mockReset()
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: RoleRepository, useClass: StubRoleRepository }],
    })
  })

  it('lists the roles the repository returns', async () => {
    list.mockResolvedValue([ROLE])

    expect(await TestBed.inject(ListRolesUseCase).execute()).toEqual([ROLE])
  })

  it('returns the role the repository finds by id', async () => {
    get.mockResolvedValue(ROLE)

    expect(await TestBed.inject(GetRoleUseCase).execute(ROLE.id)).toBe(ROLE)
    expect(get).toHaveBeenCalledWith(ROLE.id)
  })

  it('creates a role from the input and returns the saved role', async () => {
    const input: CreateRoleInput = { name: 'Catalog reviewer', permissions: ['reports:read'] }
    create.mockResolvedValue(ROLE)

    expect(await TestBed.inject(CreateRoleUseCase).execute(input)).toBe(ROLE)
    expect(create).toHaveBeenCalledWith(input)
  })

  it('updates a role from the input and returns the saved role', async () => {
    const input: UpdateRoleInput = { id: ROLE.id, description: 'Reviews reports' }
    const saved: Role = { ...ROLE, description: 'Reviews reports' }
    update.mockResolvedValue(saved)

    expect(await TestBed.inject(UpdateRoleUseCase).execute(input)).toBe(saved)
    expect(update).toHaveBeenCalledWith(input)
  })

  it('lists the permission catalogue the repository returns', async () => {
    const catalogue: PermissionCatalogueEntry[] = [
      { permission: 'reports:read', heldBy: 2, protected: false },
    ]
    listPermissionCatalogue.mockResolvedValue(catalogue)

    expect(await TestBed.inject(ListPermissionCatalogueUseCase).execute()).toEqual(catalogue)
  })
})
