import type { QueryClient } from '@tanstack/react-query'
import { QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LoginInput, LoginOutcome } from '@/entities/session/api/login'
import { sessionQuery } from '@/entities/session/api/sessionQuery'
import { createQueryClient } from '@/shared/api/createQueryClient'
import { ROUTES } from '@/shared/config/routes'
import { useLoginForm } from './useLoginForm'

type LoginState = ReturnType<typeof useLoginForm>
type Latest = { current?: LoginState }

const mocks = vi.hoisted(() => ({
  login: vi.fn<(input: LoginInput) => Promise<LoginOutcome>>(),
  navigate: vi.fn<(options: unknown) => Promise<void>>(),
  toastError: vi.fn<(message: string) => void>(),
}))

vi.mock('@/entities/session/api/login', () => ({ login: mocks.login }))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }))
vi.mock('@bitrate/ui-react', () => ({
  toast: { error: mocks.toastError, success: vi.fn<(message: string) => void>() },
}))

/** A cached answer unrelated to the session; signing in must leave it alone. */
const OTHER_KEY = ['library', 'liked']

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let client: QueryClient
let unmount: () => void = () => undefined

beforeEach(() => {
  client = createQueryClient()
  mocks.login.mockResolvedValue('signed-in')
  mocks.navigate.mockResolvedValue(undefined)
})

afterEach(() => {
  unmount()
  client.clear()
  for (const mock of Object.values(mocks)) mock.mockReset()
})

const Probe = ({ latest }: { latest: Latest }) => {
  latest.current = useLoginForm()
  return null
}

const renderLoginForm = async () => {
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
    if (!latest.current) throw new Error('useLoginForm did not render')
    return latest.current
  }
}

const fillAndSubmit = async (read: () => LoginState, email: string, password: string) => {
  await act(async () => {
    read().form.setValue('email', email)
    read().form.setValue('password', password)
  })
  await act(() => read().onSubmit())
}

describe('useLoginForm', () => {
  it('starts with an empty email and password', async () => {
    const read = await renderLoginForm()
    expect(read().form.getValues()).toEqual({ email: '', password: '' })
  })

  it('does not call the API and shows translation keys when the fields are invalid', async () => {
    const read = await renderLoginForm()
    await fillAndSubmit(read, 'not-an-email', '123')
    expect(mocks.login).not.toHaveBeenCalled()
    expect(read().form.getFieldState('email').error?.message).toBe('auth.errors.email')
    expect(read().form.getFieldState('password').error?.message).toBe('auth.errors.password')
  })

  it('does not submit the untouched empty form', async () => {
    const read = await renderLoginForm()
    await act(() => read().onSubmit())
    expect(mocks.login).not.toHaveBeenCalled()
  })

  it('signs in with the typed credentials and opens the player', async () => {
    client.setQueryData(sessionQuery.queryKey, null)
    client.setQueryData(OTHER_KEY, [])
    const read = await renderLoginForm()
    await fillAndSubmit(read, 'ada@example.com', 'secret1')
    await vi.waitFor(() => expect(mocks.navigate).toHaveBeenCalledTimes(1))
    expect(client.getQueryState(OTHER_KEY)?.isInvalidated).toBe(false)
    expect(mocks.login.mock.calls[0]?.[0]).toEqual({
      email: 'ada@example.com',
      password: 'secret1',
    })
    expect(mocks.navigate).toHaveBeenCalledWith({ href: ROUTES.home, replace: true })
    expect(client.getQueryState(sessionQuery.queryKey)?.isInvalidated).toBe(true)
  })

  it('opens the code screen when two-step verification is on', async () => {
    mocks.login.mockResolvedValue('needs-2fa')
    client.setQueryData(sessionQuery.queryKey, null)
    const read = await renderLoginForm()
    await fillAndSubmit(read, 'ada@example.com', 'secret1')
    await vi.waitFor(() => expect(mocks.navigate).toHaveBeenCalledTimes(1))
    expect(mocks.navigate).toHaveBeenCalledWith({ href: ROUTES.twoFactorLogin })
    expect(client.getQueryState(sessionQuery.queryKey)?.isInvalidated).toBe(false)
  })

  it('leaves a failed login to the form instead of a toast', async () => {
    mocks.login.mockRejectedValue(new Error('Wrong password'))
    const read = await renderLoginForm()
    await fillAndSubmit(read, 'ada@example.com', 'secret1')
    await vi.waitFor(() => expect(read().submit.isError).toBe(true))
    expect(mocks.toastError).not.toHaveBeenCalled()
    expect(mocks.navigate).not.toHaveBeenCalled()
  })
})
