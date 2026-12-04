import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const post = vi.hoisted(() => vi.fn())
const replace = vi.hoisted(() => vi.fn())

vi.mock('@shared/api/client', () => ({ clientFetchClient: { POST: post } }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh: vi.fn() }),
}))

import { DeleteAccount } from './DeleteAccount'

const openAndSubmit = async (confirmation: string) => {
  const user = userEvent.setup()
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DeleteAccount />
    </QueryClientProvider>,
  )
  await user.click(screen.getByRole('button', { name: 'Delete' }))
  expect(post).not.toHaveBeenCalled()
  await user.type(screen.getByLabelText(/^Password, or/), confirmation)
  await user.click(screen.getByRole('button', { name: 'Delete account' }))
}

describe('DeleteAccount', () => {
  beforeEach(() => {
    post.mockReset()
    replace.mockReset()
  })

  it('deletes the account after a confirmation and leaves the app', async () => {
    post.mockResolvedValue({ response: { ok: true, status: 204 } })

    await openAndSubmit('secret')

    expect(post).toHaveBeenCalledWith('/api/v1/auth/account/delete', {
      body: { password: 'secret', username: 'secret' },
    })
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1))
  })

  it('stays in place and explains a wrong password', async () => {
    post.mockResolvedValue({ response: { ok: false, status: 400 } })

    await openAndSubmit('nope')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'That does not match',
    )
    expect(replace).not.toHaveBeenCalled()
  })
})
