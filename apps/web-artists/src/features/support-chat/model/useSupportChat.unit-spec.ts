import { createSupportClient } from '@bitrate/support-core/client'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSupportChat } from './useSupportChat'
import {
  API_BASE_URL,
  ARTIST,
  type ChatProps,
  type FakeSupportClient,
  fakeSupportClient,
  savedSession,
  streamOf,
} from './useSupportChat.fixture'

vi.mock('@bitrate/support-core/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@bitrate/support-core/client')>()),
  createSupportClient: vi.fn(),
  watchOperatorReplies: vi.fn(() => () => undefined),
}))
vi.mock('@shared/api/fetchClient', () => ({
  apiBaseUrl: 'https://api.example.test',
}))

let client: FakeSupportClient

const renderChat = (props: ChatProps = ARTIST) =>
  renderHook(({ locale, owner }: ChatProps) => useSupportChat(locale, owner), {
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
  vi.restoreAllMocks()
  sessionStorage.clear()
})

describe('useSupportChat client', () => {
  it('creates one client for the API origin for the life of the chat', () => {
    const { rerender } = renderChat()
    rerender({ locale: 'uk', owner: 'artist-1' })

    expect(createSupportClient).toHaveBeenCalledTimes(1)
    expect(createSupportClient).toHaveBeenCalledWith({ baseUrl: API_BASE_URL })
  })

  it('starts with an idle, empty chat and exposes send and restore', () => {
    const { result } = renderChat()

    expect(result.current.status).toBe('idle')
    expect(result.current.messages).toEqual([])
    expect(result.current.send).toBeTypeOf('function')
    expect(result.current.restore).toBeTypeOf('function')
  })
})

describe('useSupportChat send', () => {
  it('starts an artist conversation, saves the session and streams the reply', async () => {
    const { result } = renderChat()

    await act(() => result.current.send('Help'))

    expect(client.start).toHaveBeenCalledWith('artist', 'en')
    expect(savedSession()).toEqual({
      id: 'c1',
      token: 'tok',
      owner: 'artist-1',
    })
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

  it('saves a session without a token when none is issued', async () => {
    client.start.mockResolvedValue({
      conversation: { id: 'c2', state: 'bot', messages: [] },
    })
    const { result } = renderChat({ locale: 'uk', owner: 'u1' })

    await act(() => result.current.send('Hi'))

    expect(client.start).toHaveBeenCalledWith('artist', 'uk')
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

    expect(client.start).toHaveBeenCalledWith('artist', 'pl')
    expect(savedSession()).toEqual({ id: 'c1', token: 'tok', owner: 'u9' })
  })
})
