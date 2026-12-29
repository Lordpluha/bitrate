import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useRegistrationForm } from './useRegistrationForm'
import { signUpData } from './useRegistrationForm.fixture'

const mocks = vi.hoisted(() => ({
  i18n: {
    t: (key: string) => `t:${key}`,
    tMessage: (key: string) => `m:${key}`,
  },
  registerUser: vi.fn(),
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
  checkArtistEmailAvailability: vi.fn(),
  useRegistration: () => ({ mutate: mocks.registerUser, isPending: false }),
}))

afterEach(() => {
  vi.clearAllMocks()
})

describe('useRegistrationForm password step', () => {
  it.each([
    ['an empty password', '', 'auth.validation.passwordEmpty'],
    ['nine characters', 'abcdefgh1', 'auth.validation.passwordTooShort'],
    ['no letter', '1234567890', 'auth.validation.passwordLetter'],
    ['only letters', 'abcdefghij', 'auth.validation.passwordNumberOrSymbol'],
  ])('refuses %s with the first unmet rule', async (_label, password, key) => {
    const { result } = renderHook(() => useRegistrationForm())

    await act(() => result.current.submitPassword(signUpData({ password })))

    expect(mocks.toastError).toHaveBeenCalledWith(`t:${key}`)
    expect(mocks.registerUser).not.toHaveBeenCalled()
  })

  it.each([
    ['exactly ten characters with a digit', 'abcdefghi1'],
    ['a symbol instead of a digit', 'abcdefghi!'],
  ])('registers with %s', async (_label, password) => {
    const { result } = renderHook(() => useRegistrationForm())

    await act(() => result.current.submitPassword(signUpData({ password })))

    expect(mocks.toastError).not.toHaveBeenCalled()
    expect(mocks.registerUser).toHaveBeenCalledWith(signUpData({ password }))
  })

  it('registers the trimmed, lower-cased email', async () => {
    const { result } = renderHook(() => useRegistrationForm())

    await act(() =>
      result.current.submitPassword(
        signUpData({ email: '  Artist@Bitrate.ME ' }),
      ),
    )

    expect(mocks.registerUser).toHaveBeenCalledWith(signUpData())
  })
})

describe('useRegistrationForm password rules', () => {
  it('reports nothing met for an empty password', () => {
    const { result } = renderHook(() => useRegistrationForm())

    expect(result.current.passwordRules).toEqual({
      hasLetter: false,
      hasNumberOrSpecial: false,
      hasMinLength: false,
    })
  })

  it.each([
    [
      'abc',
      { hasLetter: true, hasNumberOrSpecial: false, hasMinLength: false },
    ],
    [
      '123456789!',
      { hasLetter: false, hasNumberOrSpecial: true, hasMinLength: true },
    ],
    [
      'abcdefgh-',
      { hasLetter: true, hasNumberOrSpecial: true, hasMinLength: false },
    ],
  ])('follows the typed password %s', (password, rules) => {
    const { result } = renderHook(() => useRegistrationForm())

    act(() => result.current.form.setValue('password', password))

    expect(result.current.passwordRules).toEqual(rules)
  })
})
