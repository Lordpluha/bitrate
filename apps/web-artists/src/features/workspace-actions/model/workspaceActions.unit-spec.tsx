import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import {
  useWorkspaceActions,
  WorkspaceActionsContext,
} from './workspaceActions'

describe('useWorkspaceActions', () => {
  it('returns the actions the provider supplies', () => {
    const actions = { openAction: vi.fn(), creatingRelease: true }
    const wrapper = ({ children }: { children: ReactNode }) => (
      <WorkspaceActionsContext.Provider value={actions}>
        {children}
      </WorkspaceActionsContext.Provider>
    )

    const { result } = renderHook(() => useWorkspaceActions(), { wrapper })

    expect(result.current).toBe(actions)
  })

  it('fails loudly outside a provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => renderHook(() => useWorkspaceActions())).toThrow(
      'WorkspaceActionsProvider is required',
    )
    vi.restoreAllMocks()
  })
})
