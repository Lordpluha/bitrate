import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useRegistrationForm } from './useRegistrationForm'
import { signUpData } from './useRegistrationForm.fixture'

const mocks = vi.hoisted(() => ({
  /** Keys come back tagged, so a test can tell which translator ran. */
  i18n: {
    t: (key: string) => `t:${key}`,
    tMessage: (key: string) => `m:${key}`,
  },
  checkAvailability: vi.fn<(email: string) => Promise<boolean>>(),
  toastError: vi.fn(),
}))

vi.mock('@bitrate/ui-react', () => ({
  toast: { success: vi.fn(), error: mocks.toastError },
}))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }))
vi.mock('@shared/i18n', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@shared/i18n')>()),
  useI18n: () => mocks.i18n,
}))
vi.mock('../api/useRegistration', () => ({
  checkArtistEmailAvailability: mocks.checkAvailability,
  useRegistration: () => ({ mutate: vi.fn(), isPending: false }),
}))

const TAKEN = 'auth.registration.emailTaken'

const submitEmail = async (email: string) => {
  const hook = renderHook(() => useRegistrationForm())
  await act(() => hook.result.current.submitEmail(signUpData({ email })))
  return hook
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('useRegistrationForm email step', () => {
  it('checks and keeps the trimmed, lower-cased email, then asks for a password', async () => {
    mocks.checkAvailability.mockResolvedValue(true)

    const { result } = await submitEmail('  Artist@Bitrate.ME ')

    expect(mocks.checkAvailability).toHaveBeenCalledWith('artist@bitrate.me')
    expect(result.current.form.getValues('email')).toBe('artist@bitrate.me')
    expect(result.current.form.getFieldState('email').isDirty).toBe(true)
    expect(result.current.step).toBe('password')
    expect(mocks.toastError).not.toHaveBeenCalled()
  })

  it('validates the email it keeps', async () => {
    mocks.checkAvailability.mockResolvedValue(true)

    const { result } = await submitEmail('not-an-email')

    await waitFor(() =>
      expect(result.current.form.getFieldState('email').error?.message).toBe(
        'auth.validation.emailInvalid',
      ),
    )
  })

  it('stays on the email step and flags a taken address', async () => {
    mocks.checkAvailability.mockResolvedValue(false)

    const { result } = await submitEmail('artist@bitrate.me')

    expect(result.current.form.getFieldState('email').error).toMatchObject({
      type: 'server',
      message: TAKEN,
    })
    expect(mocks.toastError).toHaveBeenCalledWith(`t:${TAKEN}`)
    expect(result.current.step).toBe('email')
  })

  it('shows why the availability check failed', async () => {
    mocks.checkAvailability.mockRejectedValue(new Error('network down'))

    const { result } = await submitEmail('artist@bitrate.me')

    expect(result.current.form.getFieldState('email').error).toMatchObject({
      type: 'server',
      message: 'network down',
    })
    expect(mocks.toastError).toHaveBeenCalledWith('m:network down')
    expect(result.current.step).toBe('email')
  })

  it('falls back to a generic message for a non-error failure', async () => {
    mocks.checkAvailability.mockRejectedValue('offline')

    const { result } = await submitEmail('artist@bitrate.me')

    const failed = 'auth.registration.emailCheckFailed'
    expect(result.current.form.getFieldState('email').error?.message).toBe(
      failed,
    )
    expect(mocks.toastError).toHaveBeenCalledWith(`m:${failed}`)
  })

  it('hides the previous email error while the check runs', async () => {
    let answer: (available: boolean) => void = () => {}
    mocks.checkAvailability.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve
      }),
    )
    const { result } = renderHook(() => useRegistrationForm())
    act(() =>
      result.current.form.setError('email', { type: 'server', message: TAKEN }),
    )

    let pending: unknown
    act(() => {
      pending = result.current.submitEmail(signUpData())
    })

    expect(result.current.form.getFieldState('email').error).toBeUndefined()
    await act(async () => {
      answer(true)
      await pending
    })
  })
})
