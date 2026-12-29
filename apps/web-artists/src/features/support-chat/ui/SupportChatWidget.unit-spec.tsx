import { act, render, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** What the widget passes to the remote chat. */
interface RemoteProps {
  errorFallback: ReactNode
  onOpenChange: (event: { open: boolean }) => void
  open: boolean
}

const remote = vi.fn<(props: RemoteProps) => ReactNode>()
const createRemoteComponent = vi.fn((_source: unknown) => remote)
const useAuthContext = vi.fn()

vi.mock('@lordpluha/mfecp-react/host', () => ({ createRemoteComponent }))
vi.mock('@shared/api/fetchClient', () => ({ apiBaseUrl: 'https://api.test' }))
vi.mock('@shared/hooks', () => ({ useAuthContext }))
vi.mock('@shared/i18n', () => ({ useI18n: () => ({ locale: 'uk' }) }))

/** The settings are read when the modules load, so each case loads them afresh. */
async function renderWidget(env: Record<string, string | undefined> = {}) {
  vi.resetModules()
  vi.stubEnv('VITE_SUPPORT_CHAT_ENABLED', 'true')
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value)
  const panel = await import('../model/supportChatPanel')
  const { SupportChatWidget } = await import('./SupportChatWidget')
  const view = render(<SupportChatWidget />)
  const state = renderHook(() => panel.useSupportChatPanel()).result
  return { panel, state, view }
}

const lastProps = () => {
  const props = remote.mock.lastCall?.[0]
  if (!props) throw new Error('the chat was not rendered')
  return props
}

beforeEach(() => {
  remote.mockReturnValue(null)
  useAuthContext.mockReturnValue({ artist: { id: 'artist-1' } })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

describe('SupportChatWidget', () => {
  it('shows nothing while the chat is off', async () => {
    const { state } = await renderWidget({ VITE_SUPPORT_CHAT_ENABLED: 'false' })

    expect(remote).not.toHaveBeenCalled()
    expect(state.current).toEqual({ open: false, available: false })
  })

  it('gives the chat the signed-in artist, the language and the API', async () => {
    await renderWidget()

    expect(lastProps()).toMatchObject({
      apiBaseUrl: 'https://api.test',
      audience: 'artist',
      locale: 'uk',
      open: false,
      owner: 'artist-1',
    })
  })

  it('treats a signed-out visitor as a guest', async () => {
    useAuthContext.mockReturnValue({ artist: null })
    await renderWidget()

    expect(lastProps()).toMatchObject({ owner: 'guest' })
  })

  it('opens on request and closes when the chat asks to', async () => {
    const { panel, state } = await renderWidget()

    act(() => panel.setSupportChatOpen(true))
    expect(lastProps().open).toBe(true)
    expect(state.current).toEqual({ open: true, available: true })

    act(() => lastProps().onOpenChange({ open: false }))
    expect(lastProps().open).toBe(false)
  })

  it('marks the chat unavailable when it cannot be loaded', async () => {
    remote.mockImplementation(({ errorFallback }) => errorFallback)
    const { state, view } = await renderWidget()

    expect(state.current).toEqual({ open: false, available: false })
    expect(view.container).toBeEmptyDOMElement()
  })

  it('stops following the panel once it is gone', async () => {
    const { panel, view } = await renderWidget()
    view.unmount()
    remote.mockClear()

    act(() => panel.setSupportChatOpen(true))

    expect(remote).not.toHaveBeenCalled()
  })
})

describe('the address of the chat', () => {
  it.each([
    ['https://support.test', 'https://support.test/mfecp/manifest.json'],
    ['https://support.test/', 'https://support.test/mfecp/manifest.json'],
    ['', 'http://localhost:3011/mfecp/manifest.json'],
  ])('reads the manifest for "%s" from %s', async (url, manifest) => {
    await renderWidget({ VITE_SUPPORT_CHAT_URL: url })

    expect(createRemoteComponent).toHaveBeenCalledWith({
      manifest,
      name: 'SupportChat',
    })
  })
})
