import type { QueryClient } from '@tanstack/react-query'
import { QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RegisterInput } from '@/entities/session/api/register'
import { createQueryClient } from '@/shared/api/createQueryClient'
import { ROUTES } from '@/shared/config/routes'
import type { RegistrationValues } from './useRegistrationForm'
import { useRegistrationForm } from './useRegistrationForm'

type RegistrationState = ReturnType<typeof useRegistrationForm>
type Latest = { current?: RegistrationState }

const mocks = vi.hoisted(() => ({
  register: vi.fn<(input: RegisterInput) => Promise<void>>(),
  navigate: vi.fn<(options: unknown) => Promise<void>>(),
  toastError: vi.fn<(message: string) => void>(),
}))

vi.mock('@/entities/session/api/register', () => ({ register: mocks.register }))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }))
vi.mock('@bitrate/ui-react', () => ({
  toast: { error: mocks.toastError, success: vi.fn<(message: string) => void>() },
}))

const VALID: RegistrationValues = {
  fullName: 'Ada Lovelace',
  email: 'ada+desk@example.com',
  password: 'secret1',
  confirmPassword: 'secret1',
  acceptLegal: true,
}

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let client: QueryClient
let unmount: () => void = () => undefined

beforeEach(() => {
  client = createQueryClient()
  mocks.register.mockResolvedValue(undefined)
  mocks.navigate.mockResolvedValue(undefined)
})

afterEach(() => {
  unmount()
  client.clear()
  for (const mock of Object.values(mocks)) mock.mockReset()
})

const Probe = ({ latest }: { latest: Latest }) => {
  latest.current = useRegistrationForm()
  return null
}

const renderRegistrationForm = async () => {
  const latest: Latest = {}
  const root = createRoot(document.createElement('div'))
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <Probe latest={latest} />
      </QueryClientProvider>,
    )
  })
  unmount = () => act(() => root.unmount())
  return () => {
    if (!latest.current) throw new Error('useRegistrationForm did not render')
    return latest.current
  }
}

const fillAndSubmit = async (read: () => RegistrationState, values: RegistrationValues) => {
  await act(async () => {
    const { form } = read()
    form.setValue('fullName', values.fullName)
    form.setValue('email', values.email)
    form.setValue('password', values.password)
    form.setValue('confirmPassword', values.confirmPassword)
    form.setValue('acceptLegal', values.acceptLegal)
  })
  await act(() => read().onSubmit())
}

describe('useRegistrationForm', () => {
  it('starts empty with the legal terms not accepted', async () => {
    const read = await renderRegistrationForm()
    expect(read().form.getValues()).toEqual({
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptLegal: false,
    })
  })

  it('does not submit the untouched empty form', async () => {
    const read = await renderRegistrationForm()
    await act(() => read().onSubmit())
    expect(mocks.register).not.toHaveBeenCalled()
  })

  it('requires the legal terms to be accepted', async () => {
    const read = await renderRegistrationForm()
    await fillAndSubmit(read, { ...VALID, acceptLegal: false })
    expect(mocks.register).not.toHaveBeenCalled()
    expect(read().form.getFieldState('acceptLegal').error?.message).toBe('auth.errors.acceptLegal')
  })

  it('rejects invalid fields with their translation keys', async () => {
    const read = await renderRegistrationForm()
    await fillAndSubmit(read, { ...VALID, fullName: 'Al', email: 'nope' })
    expect(mocks.register).not.toHaveBeenCalled()
    expect(read().form.getFieldState('fullName').error?.message).toBe('auth.errors.fullName')
    expect(read().form.getFieldState('email').error?.message).toBe('auth.errors.email')
  })

  it('flags a mismatched confirmation on the confirmation field', async () => {
    const read = await renderRegistrationForm()
    await fillAndSubmit(read, { ...VALID, confirmPassword: 'secret2' })
    expect(mocks.register).not.toHaveBeenCalled()
    expect(read().form.getFieldState('confirmPassword').error?.message).toBe(
      'auth.errors.passwordsMatch',
    )
  })

  it('registers the typed name as the username and asks to confirm the email', async () => {
    const read = await renderRegistrationForm()
    await fillAndSubmit(read, VALID)
    await vi.waitFor(() => expect(mocks.navigate).toHaveBeenCalledTimes(1))
    expect(mocks.register).toHaveBeenCalledWith({
      username: 'Ada Lovelace',
      email: 'ada+desk@example.com',
      password: 'secret1',
    })
    expect(mocks.navigate).toHaveBeenCalledWith({
      href: `${ROUTES.verifyEmail}?email=ada%2Bdesk%40example.com`,
    })
  })

  it('leaves a failed sign-up to the form instead of a toast', async () => {
    mocks.register.mockRejectedValue(new Error('Email taken'))
    const read = await renderRegistrationForm()
    await fillAndSubmit(read, VALID)
    await vi.waitFor(() => expect(read().submit.isError).toBe(true))
    expect(mocks.toastError).not.toHaveBeenCalled()
    expect(mocks.navigate).not.toHaveBeenCalled()
  })
})
