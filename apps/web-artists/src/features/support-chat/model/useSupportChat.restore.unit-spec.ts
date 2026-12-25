import { createSupportClient } from '@bitrate/support-core/client'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSupportChat } from './useSupportChat'
import {
  ARTIST,
  type ChatProps,
  conversationView,
  type FakeSupportClient,
  fakeSupportClient,
  savedSession,
  saveSession,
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
  client.load.mockImplementation(async (id) => conversationView(id))
  client.start.mockResolvedValue({
    conversation: { id: 'new', state: 'bot', messages: [] },
  })
  client.send.mockImplementation(() => streamOf([]))
})

afterEach(() => {
  vi.clearAllMocks()
  sessionStorage.clear()
})

describe('useSupportChat restore', () => {
  it('loads the saved conversation into the chat', async () => {
    saveSession({ id: 's1', token: 'tok', owner: 'artist-1' })
    client.load.mockResolvedValue(conversationView('s1', 'operator'))
    const { result } = renderChat()

    await act(() => result.current.restore())

    expect(client.load).toHaveBeenCalledWith('s1', 'tok')
    expect(result.current.status).toBe('waiting_operator')
    expect(result.current.messages).toEqual([
      { id: 's1-m1', role: 'operator', text: 'Hi', sources: [] },
    ])
  })

  it('restores only once', async () => {
    saveSession({ id: 's1', owner: 'artist-1' })
    const { result } = renderChat()

    await act(() => result.current.restore())
    await act(() => result.current.restore())

    expect(client.load).toHaveBeenCalledTimes(1)
  })

  it('does not restore again after a restore that found nothing', async () => {
    const { result } = renderChat()

    await act(() => result.current.restore())
    saveSession({ id: 's1', owner: 'artist-1' })
    await act(() => result.current.restore())

    expect(client.load).not.toHaveBeenCalled()
  })

  it('continues the restored conversation instead of starting one', async () => {
    saveSession({ id: 's1', owner: 'artist-1' })
    const { result } = renderChat()

    await act(() => result.current.restore())
    await act(() => result.current.send('More'))

    expect(client.start).not.toHaveBeenCalled()
    expect(client.send).toHaveBeenCalledWith('s1', 'More', undefined)
  })

  it('loads nothing when no conversation was saved', async () => {
    const { result } = renderChat()

    await act(() => result.current.restore())

    expect(client.load).not.toHaveBeenCalled()
    expect(result.current.status).toBe('idle')
  })

  it('ignores a conversation saved by another owner', async () => {
    saveSession({ id: 's1', owner: 'someone-else' })
    const { result } = renderChat()

    await act(() => result.current.restore())

    expect(client.load).not.toHaveBeenCalled()
  })

  it('reads the session of the current owner after the owner changes', async () => {
    saveSession({ id: 'b1', owner: 'b' })
    const { result, rerender } = renderChat({ locale: 'en', owner: 'a' })

    rerender({ locale: 'en', owner: 'b' })
    await act(() => result.current.restore())

    expect(client.load).toHaveBeenCalledWith('b1', undefined)
  })

  it('forgets a conversation that can no longer be loaded', async () => {
    saveSession({ id: 's1', owner: 'artist-1' })
    client.load.mockRejectedValue(new Error('gone'))
    const { result } = renderChat()

    await act(() => result.current.restore())

    expect(savedSession()).toBeNull()
    expect(result.current.status).toBe('idle')
    await act(() => result.current.send('Hi'))
    expect(client.start).toHaveBeenCalledTimes(1)
    expect(client.send).toHaveBeenCalledWith('new', 'Hi', undefined)
  })
})

describe('useSupportChat owner change', () => {
  it("drops the previous owner's chat and restores the new owner's", async () => {
    saveSession({ id: 'a1', owner: 'a' })
    const { result, rerender } = renderChat({ locale: 'en', owner: 'a' })
    await act(() => result.current.restore())
    expect(result.current.messages).toHaveLength(1)

    saveSession({ id: 'b1', owner: 'b' })
    rerender({ locale: 'en', owner: 'b' })

    expect(result.current.messages).toEqual([])
    expect(result.current.status).toBe('idle')
    await act(() => result.current.restore())
    expect(client.load).toHaveBeenLastCalledWith('b1', undefined)
    expect(result.current.messages[0]?.id).toBe('b1-m1')
  })

  it('starts a new conversation for the new owner', async () => {
    saveSession({ id: 'a1', owner: 'a' })
    const { result, rerender } = renderChat({ locale: 'en', owner: 'a' })
    await act(() => result.current.restore())

    rerender({ locale: 'en', owner: 'b' })
    await act(() => result.current.send('Hi'))

    expect(client.start).toHaveBeenCalledTimes(1)
    expect(client.send).toHaveBeenCalledWith('new', 'Hi', undefined)
  })

  it('keeps the chat when the owner stays the same', async () => {
    saveSession({ id: 'a1', owner: 'a' })
    const { result, rerender } = renderChat({ locale: 'en', owner: 'a' })
    await act(() => result.current.restore())

    rerender({ locale: 'uk', owner: 'a' })

    expect(result.current.messages).toHaveLength(1)
  })
})
