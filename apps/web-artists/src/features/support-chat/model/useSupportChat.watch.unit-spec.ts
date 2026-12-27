import {
  createSupportClient,
  type SupportChatState,
  type WatchOperatorRepliesInput,
  watchOperatorReplies,
} from '@bitrate/support-core/client'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSupportChat } from './useSupportChat'
import {
  ARTIST,
  conversationView,
  type FakeSupportClient,
  fakeSupportClient,
  saveSession,
  streamOf,
} from './useSupportChat.fixture'

vi.mock('@bitrate/support-core/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@bitrate/support-core/client')>()),
  createSupportClient: vi.fn(),
  watchOperatorReplies: vi.fn(),
}))
vi.mock('@shared/api/fetchClient', () => ({
  apiBaseUrl: 'https://api.example.test',
}))

let client: FakeSupportClient
const stop = vi.fn()

const OPERATOR_REPLY: SupportChatState = {
  status: 'idle',
  messages: [{ id: 'r1', role: 'operator', text: 'Solved', sources: [] }],
}

const renderChat = () =>
  renderHook(() => useSupportChat(ARTIST.locale, ARTIST.owner))

const watched = (): WatchOperatorRepliesInput => {
  const input = vi.mocked(watchOperatorReplies).mock.lastCall?.[0]
  if (!input) throw new Error('operator replies are not watched')
  return input
}

/** Restores a saved conversation in the given state. */
const restoreChat = async (state: 'bot' | 'operator') => {
  saveSession({ id: 's1', token: 'tok', owner: ARTIST.owner })
  client.load.mockResolvedValue(conversationView('s1', state))
  const rendered = renderChat()
  await act(() => rendered.result.current.restore())
  return rendered
}

beforeEach(() => {
  client = fakeSupportClient()
  vi.mocked(createSupportClient).mockReturnValue(client)
  vi.mocked(watchOperatorReplies).mockReturnValue(stop)
})

afterEach(() => {
  vi.clearAllMocks()
  vi.restoreAllMocks()
  sessionStorage.clear()
})

describe('useSupportChat operator replies', () => {
  it('does not poll while the assistant holds the conversation', async () => {
    await restoreChat('bot')

    expect(watchOperatorReplies).not.toHaveBeenCalled()
  })

  it('does not poll a fresh chat', () => {
    renderChat()

    expect(watchOperatorReplies).not.toHaveBeenCalled()
  })

  it('polls the restored conversation while an operator holds it', async () => {
    const { unmount } = await restoreChat('operator')
    client.load.mockClear()
    const view = conversationView('s1', 'operator')
    client.load.mockResolvedValue(view)

    await expect(watched().load()).resolves.toBe(view)

    expect(watchOperatorReplies).toHaveBeenCalledTimes(1)
    expect(client.load).toHaveBeenCalledWith('s1', 'tok')
    expect(stop).not.toHaveBeenCalled()
    unmount()
    expect(stop).toHaveBeenCalled()
  })

  it('shows what the poll loaded', async () => {
    const { result } = await restoreChat('operator')

    act(() => watched().onState(OPERATOR_REPLY))

    expect(result.current.status).toBe('idle')
    expect(result.current.messages).toEqual(OPERATOR_REPLY.messages)
  })

  it('stops polling once the operator resolved the chat', async () => {
    await restoreChat('operator')

    act(() => watched().onState(OPERATOR_REPLY))

    expect(stop).toHaveBeenCalledTimes(1)
  })

  it('ignores a poll that lands while the user sends', async () => {
    const { result } = await restoreChat('operator')
    const { onState } = watched()
    client.send.mockImplementation(async function* () {
      yield* []
      await new Promise<never>(() => undefined)
    })

    await act(async () => {
      void result.current.send('Still there?')
    })
    act(() => onState(OPERATOR_REPLY))

    expect(result.current.status).toBe('sending')
    expect(result.current.messages.at(-1)?.text).toBe('Still there?')
  })

  it('skips ticks while the tab is hidden', async () => {
    await restoreChat('operator')
    const hidden = vi.spyOn(document, 'hidden', 'get')

    hidden.mockReturnValue(true)
    expect(watched().isHidden?.()).toBe(true)
    hidden.mockReturnValue(false)
    expect(watched().isHidden?.()).toBe(false)
  })

  it('starts polling once a reply hands the chat to an operator', async () => {
    client.start.mockResolvedValue({
      conversation: { id: 'c1', state: 'bot', messages: [] },
    })
    client.send.mockImplementation(() =>
      streamOf([{ type: 'done', outcome: 'handed-off', grounded: false }]),
    )
    const { result } = renderChat()

    await act(() => result.current.send('Human please'))

    expect(result.current.status).toBe('waiting_operator')
    expect(watchOperatorReplies).toHaveBeenCalledTimes(1)
    expect(watched().load).toBeTypeOf('function')
  })
})
