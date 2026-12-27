import {
  createSupportClient,
  SupportClientError,
} from '@bitrate/support-core/client'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type UseSupportChatInput, useSupportChat } from './useSupportChat'
import {
  type FakeSupportClient,
  failingStream,
  fakeSupportClient,
  GUEST,
  savedSession,
  streamOf,
} from './useSupportChat.fixture'

vi.mock('@bitrate/support-core/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@bitrate/support-core/client')>()),
  createSupportClient: vi.fn(),
  watchOperatorReplies: vi.fn(() => () => undefined),
}))
vi.mock('@shared/api/client', () => ({ fetchWithAuthRefresh: vi.fn() }))

let client: FakeSupportClient

const renderChat = (props: UseSupportChatInput = GUEST) =>
  renderHook((input: UseSupportChatInput) => useSupportChat(input), {
    initialProps: props,
  })

beforeEach(() => {
  client = fakeSupportClient()
  vi.mocked(createSupportClient).mockReturnValue(client)
  client.start.mockResolvedValue({
    conversation: { id: 'c1', state: 'bot', messages: [] },
    token: 'tok',
  })
  client.send.mockImplementation(() =>
    streamOf([
      { type: 'text-delta', text: 'Hello' },
      { type: 'done', outcome: 'answered', grounded: true },
    ]),
  )
})

afterEach(() => {
  vi.clearAllMocks()
  sessionStorage.clear()
})

describe('useSupportChat send', () => {
  it('starts with an idle, empty chat and exposes send and restore', () => {
    const { result } = renderChat()

    expect(result.current.status).toBe('idle')
    expect(result.current.messages).toEqual([])
    expect(result.current.send).toBeTypeOf('function')
    expect(result.current.restore).toBeTypeOf('function')
  })

  it('starts a conversation, saves the guest session and streams the reply', async () => {
    const { result } = renderChat()

    await act(() => result.current.send('Help'))

    expect(client.start).toHaveBeenCalledWith('listener', 'en')
    expect(savedSession()).toEqual({ id: 'c1', token: 'tok', owner: 'guest' })
    expect(client.send).toHaveBeenCalledWith('c1', 'Help', 'tok')
    expect(result.current.status).toBe('idle')
    expect(
      result.current.messages.map(({ role, text }) => [role, text]),
    ).toEqual([
      ['user', 'Help'],
      ['assistant', 'Hello'],
    ])
  })

  it('shows the user message while the reply is pending', async () => {
    client.start.mockReturnValue(new Promise(() => undefined))
    const { result } = renderChat()

    await act(async () => {
      void result.current.send('Help')
    })

    expect(result.current.status).toBe('sending')
    expect(result.current.messages[0]).toMatchObject({
      role: 'user',
      text: 'Help',
    })
  })

  it('saves a signed-in session without a token', async () => {
    client.start.mockResolvedValue({
      conversation: { id: 'c2', state: 'bot', messages: [] },
    })
    const { result } = renderChat({ locale: 'uk', owner: 'u1' })

    await act(() => result.current.send('Hi'))

    expect(client.start).toHaveBeenCalledWith('listener', 'uk')
    expect(savedSession()).toEqual({ id: 'c2', owner: 'u1' })
    expect(client.send).toHaveBeenCalledWith('c2', 'Hi', undefined)
  })

  it('reuses the conversation for the next message', async () => {
    const { result } = renderChat()

    await act(() => result.current.send('One'))
    await act(() => result.current.send('Two'))

    expect(client.start).toHaveBeenCalledTimes(1)
    expect(client.send).toHaveBeenLastCalledWith('c1', 'Two', 'tok')
  })

  it('uses the current locale and owner after they change', async () => {
    const { result, rerender } = renderChat()

    rerender({ locale: 'pl', owner: 'u9' })
    await act(() => result.current.send('Hi'))

    expect(client.start).toHaveBeenCalledWith('listener', 'pl')
    expect(savedSession()).toEqual({ id: 'c1', token: 'tok', owner: 'u9' })
  })
})

describe('useSupportChat send failures', () => {
  it('forgets a conversation the API no longer has (404)', async () => {
    const { result } = renderChat()
    await act(() => result.current.send('One'))
    client.send.mockImplementationOnce(() =>
      failingStream(new SupportClientError(404)),
    )

    await act(() => result.current.send('Two'))

    expect(result.current.status).toBe('error')
    expect(savedSession()).toBeNull()
    await act(() => result.current.send('Three'))
    expect(client.start).toHaveBeenCalledTimes(2)
  })

  it('keeps the conversation after another failure and reports its status', async () => {
    const { result } = renderChat()
    await act(() => result.current.send('One'))
    client.send.mockImplementationOnce(() =>
      failingStream(new SupportClientError(429)),
    )

    await act(() => result.current.send('Two'))

    expect(result.current.status).toBe('limited')
    expect(savedSession()).toEqual({ id: 'c1', token: 'tok', owner: 'guest' })
    expect(result.current.messages.map(({ text }) => text)).toEqual([
      'One',
      'Hello',
      'Two',
    ])
  })

  it('reports the service unavailable when no response arrived', async () => {
    client.start.mockRejectedValue(new TypeError('Failed to fetch'))
    const { result } = renderChat()

    await act(() => result.current.send('Help'))

    expect(result.current.status).toBe('unavailable')
    expect(result.current.messages.map(({ text }) => text)).toEqual(['Help'])
  })
})
