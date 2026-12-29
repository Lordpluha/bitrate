import { act, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const openAction = vi.fn()
vi.mock('@features/workspace-actions', () => ({
  useWorkspaceActions: () => ({ openAction }),
}))
vi.mock('@shared/i18n', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@shared/i18n')>()),
  useI18n: () => ({ t: (key: string) => key }),
}))

/** The flag is read when the module loads, so each case loads it afresh. */
async function renderSupport(enabled: string) {
  vi.resetModules()
  vi.stubEnv('VITE_SUPPORT_CHAT_ENABLED', enabled)
  const panel = await import('@features/support-chat/model/supportChatPanel')
  const { DashboardSupport } = await import('./DashboardSupport')
  render(<DashboardSupport />)
  const state = renderHook(() => panel.useSupportChatPanel()).result
  return { panel, state }
}

describe('DashboardSupport', () => {
  beforeEach(() => {
    openAction.mockClear()
    vi.unstubAllEnvs()
  })

  it('opens the support chat', async () => {
    const { state } = await renderSupport('true')
    await userEvent.click(screen.getByRole('button', { name: 'shell.support' }))

    expect(state.current.open).toBe(true)
    expect(openAction).not.toHaveBeenCalled()
  })

  it('explains how to get support while the chat is off', async () => {
    await renderSupport('false')
    await userEvent.click(screen.getByRole('button', { name: 'shell.support' }))

    expect(openAction).toHaveBeenCalledWith('support')
  })

  it('explains how to get support when the chat could not be loaded', async () => {
    const { panel, state } = await renderSupport('true')
    act(() => panel.markSupportChatUnavailable())
    await userEvent.click(screen.getByRole('button', { name: 'shell.support' }))

    expect(openAction).toHaveBeenCalledWith('support')
    expect(state.current.open).toBe(false)
  })
})
