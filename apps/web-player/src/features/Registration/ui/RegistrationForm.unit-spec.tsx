import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RegistrationForm } from './RegistrationForm'

const mutateAsync = vi.fn()

vi.mock('@shared/api/client', () => ({
  clientFetchClient: {
    GET: vi.fn().mockResolvedValue({ response: { ok: false } }),
  },
  useMutation: () => ({ error: null, isPending: false, mutateAsync }),
}))
vi.mock('@shared/api/feedback', () => ({ showApiErrorToast: vi.fn() }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))

const fillAccount = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(
    screen.getByRole('textbox', { name: 'Full Name' }),
    'Maya Rivers',
  )
  await user.type(
    screen.getByRole('textbox', { name: 'Email Address' }),
    'listener@example.com',
  )
  await user.type(screen.getByLabelText('Password'), 'Str0ng!Passw0rd')
}

const consentBox = () =>
  screen.getByRole('checkbox', { name: /at least 16 years old/i })

describe('RegistrationForm consent', () => {
  beforeEach(() => {
    mutateAsync.mockReset()
    mutateAsync.mockResolvedValue({})
  })

  it('does not register while the consent box is unticked', async () => {
    const user = userEvent.setup()
    render(<RegistrationForm />)

    await fillAccount(user)
    await user.click(screen.getByRole('button', { name: 'Register' }))

    await waitFor(() =>
      expect(consentBox()).toHaveAttribute('aria-invalid', 'true'),
    )
    expect(
      screen.getByText(
        'You must accept the Terms of Use and Community Guidelines',
      ),
    ).toBeInTheDocument()
    expect(mutateAsync).not.toHaveBeenCalled()
    expect(consentBox()).toHaveFocus()
  })

  it('says consent is required when Google is used before the box is ticked', async () => {
    const user = userEvent.setup()
    render(<RegistrationForm />)

    await user.click(
      screen.getByRole('button', { name: 'Continue with Google' }),
    )

    await waitFor(() =>
      expect(consentBox()).toHaveAttribute('aria-invalid', 'true'),
    )
    expect(
      screen.getByText(
        'You must accept the Terms of Use and Community Guidelines',
      ),
    ).toBeInTheDocument()
    expect(consentBox()).toHaveFocus()
    expect(mutateAsync).not.toHaveBeenCalled()
  })

  it('registers once the consent box is ticked', async () => {
    const user = userEvent.setup()
    render(<RegistrationForm />)

    await fillAccount(user)
    await user.click(consentBox())
    await user.click(screen.getByRole('button', { name: 'Register' }))

    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith({
        body: {
          acceptLegal: true,
          email: 'listener@example.com',
          password: 'Str0ng!Passw0rd',
          username: 'Maya Rivers',
        },
      }),
    )
  })
})
