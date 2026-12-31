import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SupportChat, type SupportChatLabels } from './support-chat'

const labels: SupportChatLabels = {
  open: 'Open support chat',
  close: 'Close support chat',
  title: 'Support',
  placeholder: 'Ask a question',
  send: 'Send',
  emptyTitle: 'How can we help?',
  emptyDescription: 'Ask about your account or releases.',
  sources: 'Sources',
  operator: 'Bitrate team',
  status: {
    waiting_operator: 'An operator will reply here.',
    error: 'Something went wrong. Try again.',
    limited: 'Too many messages. Wait a moment.',
    offline: 'You are offline.',
    unavailable: 'The chat is temporarily unavailable. Try again later.',
  },
}

describe('SupportChat', () => {
  it('shows the conversation with the sources of an answer', () => {
    render(
      <SupportChat
        defaultOpen
        labels={labels}
        status="idle"
        onSend={() => {}}
        messages={[
          { id: '1', role: 'user', text: 'How do I delete my account?' },
          {
            id: '2',
            role: 'assistant',
            text: 'Email us.',
            sources: [{ title: 'Privacy Policy', url: 'https://bitrate.me/legal/privacy' }],
          },
        ]}
      />,
    )

    expect(screen.getByText('How do I delete my account?')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      'https://bitrate.me/legal/privacy',
    )
  })

  it('sends the typed message on Enter and clears the field', async () => {
    const onSend = vi.fn()
    render(<SupportChat defaultOpen labels={labels} status="idle" messages={[]} onSend={onSend} />)

    expect(screen.getByText('How can we help?')).toBeInTheDocument()
    await userEvent.type(screen.getByPlaceholderText('Ask a question'), 'Hello{Enter}')

    expect(onSend).toHaveBeenCalledWith('Hello')
    expect(screen.getByPlaceholderText('Ask a question')).toHaveValue('')
  })

  it('blocks sending while a reply is streaming', () => {
    render(
      <SupportChat
        defaultOpen
        labels={labels}
        status="streaming"
        messages={[]}
        onSend={() => {}}
      />,
    )

    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
  })

  it.each([
    ['waiting_operator', 'An operator will reply here.'],
    ['limited', 'Too many messages. Wait a moment.'],
    ['unavailable', 'The chat is temporarily unavailable. Try again later.'],
  ] as const)('tells the user when the status is %s', (status, text) => {
    render(
      <SupportChat defaultOpen labels={labels} status={status} messages={[]} onSend={() => {}} />,
    )

    expect(screen.getByRole('status')).toHaveTextContent(text)
  })

  it('lets the user try again when the chat is temporarily unavailable', () => {
    render(
      <SupportChat
        defaultOpen
        labels={labels}
        status="unavailable"
        messages={[]}
        onSend={() => {}}
      />,
    )

    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled()
  })

  it('marks its panel so pages with their own gestures leave it scrollable', () => {
    render(
      <SupportChat defaultOpen labels={labels} status="idle" messages={[]} onSend={() => {}} />,
    )

    expect(screen.getByText('How can we help?').closest('[data-support-chat]')).not.toBeNull()
  })

  it('keeps the button and the panel on one layer', () => {
    render(
      <SupportChat defaultOpen labels={labels} messages={[]} onSend={() => {}} status="idle" />,
    )

    const panel = screen.getByText('How can we help?').closest('[data-support-chat]')
    expect(screen.getByRole('button', { name: 'Open support chat' })).toHaveClass('z-[85]')
    // The positioner makes the stacking context, so a layer on the panel itself has no effect.
    expect(panel?.parentElement).toHaveClass('z-[85]')
  })

  it('lets the app open the panel and reports a request to close it', async () => {
    const onOpenChange = vi.fn()
    const chat = (open: boolean) => (
      <SupportChat
        labels={labels}
        messages={[]}
        onOpenChange={onOpenChange}
        onSend={() => {}}
        open={open}
        status="idle"
      />
    )
    const { rerender } = render(chat(false))
    expect(screen.queryByText('How can we help?')).not.toBeInTheDocument()

    rerender(chat(true))
    expect(await screen.findByText('How can we help?')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Close support chat' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.getByText('How can we help?')).toBeInTheDocument()
  })
})
