import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RegistrationFormData } from '../validation/RegistrationForm.validation'
import { useRegistrationForm } from './useRegistrationForm'
import { signUpData } from './useRegistrationForm.fixture'

type RegistrationCallbacks = {
  onSuccess: (data: unknown, variables: RegistrationFormData) => void
  onError: (error: Error) => void
}

const mocks = vi.hoisted(() => ({
  /** Keys come back tagged, so a test can tell which translator ran. */
  i18n: {
    t: (key: string) => `t:${key}`,
    tMessage: (key: string) => `m:${key}`,
  },
  callbacks: { current: undefined as RegistrationCallbacks | undefined },
  navigate: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}))

vi.mock('@bitrate/ui-react', () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}))
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => mocks.navigate,
}))
vi.mock('@shared/i18n', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@shared/i18n')>()),
  useI18n: () => mocks.i18n,
}))
vi.mock('../api/useRegistration', () => ({
  checkArtistEmailAvailability: async () => true,
  useRegistration: (options: RegistrationCallbacks) => {
    mocks.callbacks.current = options
    return { mutate: vi.fn(), isPending: false }
  },
}))

const TAKEN = 'auth.registration.emailTaken'

const callbacks = (): RegistrationCallbacks => {
  if (!mocks.callbacks.current) throw new Error('useRegistration not called')
  return mocks.callbacks.current
}

/** Renders the form already on the password step, with a password typed. */
const onPasswordStep = async () => {
  const { result } = renderHook(() => useRegistrationForm())
  await act(() => result.current.submitEmail(signUpData()))
  act(() => result.current.form.setValue('password', 'correct-horse-7'))
  expect(result.current.step).toBe('password')
  return result
}

afterEach(() => {
  vi.clearAllMocks()
  mocks.callbacks.current = undefined
})

describe('useRegistrationForm registration outcome', () => {
  it('announces the account and opens email verification for that address', () => {
    renderHook(() => useRegistrationForm())

    act(() => callbacks().onSuccess({ id: 'artist-1' }, signUpData()))

    expect(mocks.toastSuccess).toHaveBeenCalledWith(
      't:auth.registration.created',
    )
    expect(mocks.navigate).toHaveBeenCalledWith({
      to: '/verify-email',
      search: { email: 'artist@bitrate.me' },
    })
  })

  it('sends a taken address back to the email step without the password', async () => {
    const result = await onPasswordStep()

    act(() => callbacks().onError(new Error('Artist Already Exists')))

    expect(result.current.step).toBe('email')
    expect(result.current.form.getValues('password')).toBe('')
    expect(result.current.form.getFieldState('email').error).toMatchObject({
      type: 'server',
      message: TAKEN,
    })
    expect(mocks.toastError).not.toHaveBeenCalled()
  })

  it('reports any other failure and keeps the password step', async () => {
    const result = await onPasswordStep()

    act(() => callbacks().onError(new Error('auth.registration.failed')))

    expect(mocks.toastError).toHaveBeenCalledWith('m:auth.registration.failed')
    expect(result.current.step).toBe('password')
    expect(result.current.form.getValues('password')).toBe('correct-horse-7')
    expect(result.current.form.getFieldState('email').error).toBeUndefined()
  })
})

describe('useRegistrationForm back to email', () => {
  it('returns to the email step with both fields cleared of errors', async () => {
    const result = await onPasswordStep()
    act(() => {
      result.current.form.setError('email', { type: 'server', message: TAKEN })
      result.current.form.setError('password', {
        type: 'server',
        message: 'auth.validation.passwordTooShort',
      })
    })

    act(() => result.current.backToEmailStep())

    expect(result.current.step).toBe('email')
    expect(result.current.form.getFieldState('email').error).toBeUndefined()
    expect(result.current.form.getFieldState('password').error).toBeUndefined()
  })
})
