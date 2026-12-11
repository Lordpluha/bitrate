import { describe, expect, it } from 'vitest'
import { staffDivergenceLabel } from './staff-divergence-label'
import { staffMember as member } from '@testing/staff'

describe('staffDivergenceLabel', () => {
  it('is null when the operator matches the template', () => {
    expect(staffDivergenceLabel(member())).toBeNull()
  })

  it('shows both counts and the role name when the operator both gained and lost permissions', () => {
    const label = staffDivergenceLabel(
      member({
        role: { id: 'role-id', name: 'MODERATOR', permissions: ['reports:read'] },
        permissions: ['staff:write', 'staff:read'],
      }),
    )

    expect(label).toBe('+2 / −1')
  })

  it('is null for a built-in ADMIN holder', () => {
    const label = staffDivergenceLabel(
      member({ role: { id: 'admin-role', name: 'ADMIN', permissions: [] }, permissions: [] }),
    )

    expect(label).toBeNull()
  })
})
