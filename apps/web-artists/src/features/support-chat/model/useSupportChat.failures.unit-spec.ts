import {
  createSupportClient,
  SupportClientError,
} from '@bitrate/support-core/client'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSupportChat } from './useSupportChat'
import {
  ARTIST,
  type ChatProps,
  type FakeSupportClient,
  failingStream,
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
    expect(savedSession()).toEqual({
      id: 'c1',
      token: 'tok',
      owner: 'artist-1',
    })
    expect(result.current.messages.map(({ text }) => text)).toEqual([
      'One',
      'Hello',
      'Two',
    ])
  })

  it('reports the service unavailable when no response arrived online', async () => {
    client.start.mockRejectedValue(new TypeError('Failed to fetch'))
    const { result } = renderChat()

    await act(() => result.current.send('Help'))

    expect(result.current.status).toBe('unavailable')
    expect(result.current.messages.map(({ text }) => text)).toEqual(['Help'])
  })

  it('reports the user offline when the browser has no connection', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    client.start.mockRejectedValue(new TypeError('Failed to fetch'))
    const { result } = renderChat()

    await act(() => result.current.send('Help'))

    expect(result.current.status).toBe('offline')
  })
})
