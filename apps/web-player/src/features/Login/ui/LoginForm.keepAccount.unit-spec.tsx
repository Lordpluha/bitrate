import {
  QueryClient,
  QueryClientProvider,
  type UseMutationOptions,
} from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type RestoreOptions = UseMutationOptions<unknown, Error, unknown>

const push = vi.hoisted(() => vi.fn())
const request = vi.hoisted(() => vi.fn())
const search = vi.hoisted(() => ({ value: '' }))

vi.mock('@shared/api/client', async () => {
  const { useMutation } = await import('@tanstack/react-query')
  return {
    clientFetchClient: {
      GET: vi.fn().mockResolvedValue({ response: { ok: false } }),
    },
    useMutation: (_: string, path: string, options: RestoreOptions) =>
      useMutation({
        ...options,
        mutationFn: (input: unknown) => request(path, input),
      }),
  }
})
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(search.value),
}))

import { LoginForm } from './LoginForm'

const LOGIN = '/api/v1/auth/login'
const RESTORE = '/api/v1/auth/account/restore'
const credentials = {
  body: { email: 'listener@example.com', password: 'Str0ng!Passw0rd' },
}

const renderForm = () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LoginForm />
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

/** Logs in to an account its owner deleted, up to the offer to keep it. */
const logInToDeletedAccount = async (restore: () => Promise<unknown>) => {
  request.mockImplementation((path: string) =>
    path === LOGIN
      ? Promise.reject({ code: 'errors.auth.account_deletion_pending' })
      : restore(),
  )
  const user = renderForm()
  await user.type(
    screen.getByRole('textbox', { name: 'Email Address' }),
    credentials.body.email,
  )
  await user.type(screen.getByLabelText('Password'), credentials.body.password)
  await user.click(
    screen.getByRole('checkbox', { name: /at least 16 years old/i }),
  )
  await user.click(screen.getByRole('button', { name: 'Log in' }))
  const keep = await screen.findByRole('button', {
    name: 'Keep my account and log in',
  })
  expect(request).not.toHaveBeenCalledWith(RESTORE, expect.anything())
  return { keep, user }
}

describe('LoginForm for an account being deleted', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    search.value = ''
  })

  it('keeps the account and opens the player', async () => {
    const { keep, user } = await logInToDeletedAccount(async () => ({}))

    await user.click(keep)

    expect(request).toHaveBeenCalledWith(RESTORE, credentials)
    await waitFor(() => expect(push).toHaveBeenCalledWith('/main'))
  })

  it('still asks for the second factor', async () => {
    const { keep, user } = await logInToDeletedAccount(async () => ({
      requires2fa: true,
    }))

    await user.click(keep)

    await waitFor(() => expect(push).toHaveBeenCalledTimes(1))
    expect(push).not.toHaveBeenCalledWith('/main')
  })

  it('locks the form while the account is being kept', async () => {
    const { keep, user } = await logInToDeletedAccount(
      () => new Promise(() => {}),
    )

    await user.click(keep)

    expect(
      await screen.findByRole('button', { name: 'Logging in...' }),
    ).toBeDisabled()
  })

  it('shows why the account could not be kept', async () => {
    const { keep, user } = await logInToDeletedAccount(() =>
      Promise.reject({ message: 'Wrong password' }),
    )

    await user.click(keep)

    expect(await screen.findByText('Wrong password')).toBeInTheDocument()
    expect(push).not.toHaveBeenCalled()
  })

  it('lets a Google user keep the account by continuing once more', async () => {
    search.value = 'error=oauth_deletion_pending'
    const user = renderForm()

    await user.click(
      screen.getByRole('checkbox', { name: /at least 16 years old/i }),
    )

    expect(
      screen.getByRole('link', { name: 'Continue with Google' }),
    ).toHaveAttribute('href', expect.stringContaining('restoreAccount=true'))
    expect(
      screen.queryByRole('button', { name: 'Keep my account and log in' }),
    ).not.toBeInTheDocument()
  })

  it('never cancels a deletion on an ordinary Google sign-in', async () => {
    const user = renderForm()

    await user.click(
      screen.getByRole('checkbox', { name: /at least 16 years old/i }),
    )

    expect(
      screen.getByRole('link', { name: 'Continue with Google' }),
    ).toHaveAttribute('href', expect.not.stringContaining('restoreAccount'))
  })
})
