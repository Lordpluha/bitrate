import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { conversation, supportApi } from '../../tests/support-api'
import { readSupportSession, saveSupportSession } from '../model/support-session'
import { SupportChat, type SupportChatProps } from './SupportChat'
import exposed from './SupportChat.expose'

const props = (overrides: Partial<SupportChatProps> = {}): SupportChatProps => ({
  apiBaseUrl: 'https://api.test',
  audience: 'listener',
  fetch: supportApi(),
  locale: 'en',
  owner: 'guest',
  ...overrides,
})

const openPanel = () => userEvent.click(screen.getByRole('button', { name: 'Open support chat' }))

describe('SupportChat', () => {
  it('starts a conversation with the first message and shows the streamed answer', async () => {
    const fetch = supportApi()
    render(<SupportChat {...props({ audience: 'artist', fetch })} />)
    await openPanel()
    await userEvent.type(
      screen.getByPlaceholderText('Ask a question'),
      'Where is my avatar?{Enter}',
    )

    expect(await screen.findByText('Open settings.')).toBeInTheDocument()
    expect(screen.getByText('Where is my avatar?')).toBeInTheDocument()
    const [url, init] = fetch.mock.calls[0] ?? []
    expect(url).toBe('https://api.test/api/v1/support/conversations')
    expect(JSON.parse(String(init?.body))).toEqual({ audience: 'artist', locale: 'en' })
    expect(readSupportSession('artist', 'guest')).toEqual({
      id: 'c1',
      token: 'guest-token',
      owner: 'guest',
    })
  })

  it('opens on the host’s request, restores the saved conversation and reports closing', async () => {
    saveSupportSession('listener', { id: 'c1', token: 't1', owner: 'guest' })
    const onOpenChange = vi.fn()
    const shared = props({
      fetch: supportApi(conversation([{ role: 'operator', text: 'Hello again' }])),
      onOpenChange,
    })
    const { rerender } = render(<SupportChat {...shared} open={false} />)
    expect(shared.fetch).not.toHaveBeenCalled()

    rerender(<SupportChat {...shared} open />)
    expect(await screen.findByText('Hello again')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Close support chat' }))
    expect(onOpenChange).toHaveBeenCalledWith({ open: false })
  })

  it('drops the conversation when another account takes over', async () => {
    saveSupportSession('listener', { id: 'c1', owner: 'user-1' })
    const shared = props({
      fetch: supportApi(conversation([{ role: 'user', text: 'My private question' }])),
    })
    const { rerender } = render(<SupportChat {...shared} owner="user-1" />)
    await openPanel()
    expect(await screen.findByText('My private question')).toBeInTheDocument()

    rerender(<SupportChat {...shared} owner="user-2" />)
    expect(screen.queryByText('My private question')).not.toBeInTheDocument()
  })

  it('does not show a conversation that finished loading after the account changed', async () => {
    saveSupportSession('listener', { id: 'c1', owner: 'user-1' })
    const answer = Promise.withResolvers<Response>()
    const shared = props({ fetch: vi.fn(() => answer.promise) })
    const { rerender } = render(<SupportChat {...shared} owner="user-1" />)
    await openPanel()
    rerender(<SupportChat {...shared} owner="user-2" />)
    await act(async () => {
      const late = conversation([{ role: 'user', text: 'My private question' }])
      answer.resolve(new Response(JSON.stringify(late)))
    })

    expect(screen.getByText('How can we help?')).toBeInTheDocument()
    expect(screen.queryByText('My private question')).not.toBeInTheDocument()
  })

  it('forgets a conversation the API no longer has', async () => {
    saveSupportSession('listener', { id: 'gone', owner: 'guest' })
    render(
      <SupportChat {...props({ fetch: vi.fn(async () => new Response(null, { status: 404 })) })} />,
    )
    await openPanel()

    await waitFor(() => expect(readSupportSession('listener', 'guest')).toBeUndefined())
    expect(screen.getByText('How can we help?')).toBeInTheDocument()
  })

  it('says the chat is unavailable when the API is down', async () => {
    render(
      <SupportChat {...props({ fetch: vi.fn(async () => new Response(null, { status: 503 })) })} />,
    )
    await openPanel()
    await userEvent.type(screen.getByPlaceholderText('Ask a question'), 'Hi{Enter}')

    expect(await screen.findByRole('status')).toHaveTextContent('temporarily unavailable')
  })

  it('is exposed under the name the hosts ask for', () => {
    expect(exposed.meta).toMatchObject({ name: 'SupportChat', events: ['openChange'] })
  })
})
