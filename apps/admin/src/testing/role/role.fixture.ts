import type { Role } from '@domain/role'

/** A custom role with no permissions and nobody holding it. */
export function role(overrides: Partial<Role> = {}): Role {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    name: 'Catalog reviewer',
    description: null,
    builtIn: false,
    permissions: [],
    holders: 0,
    divergentHolders: 0,
    createdAt: new Date('2026-09-01T00:00:00.000Z'),
    updatedAt: new Date('2026-09-01T00:00:00.000Z'),
    ...overrides,
  }
}
