import type { QueryClient } from '@tanstack/react-query'
import { QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { sessionQuery } from '@/entities/session/api/sessionQuery'
import { createQueryClient } from '@/shared/api/createQueryClient'
import { ROUTES } from '@/shared/config/routes'
import { useTwoFactorForm } from './useTwoFactorForm'

type TwoFactorState = ReturnType<typeof useTwoFactorForm>
type Latest = { current?: TwoFactorState }

const mocks = vi.hoisted(() => ({
  verifyTwoFactorLogin: vi.fn<(code: string) => Promise<void>>(),
  navigate: vi.fn<(options: unknown) => Promise<void>>(),
  toastError: vi.fn<(message: string) => void>(),
}))

vi.mock('@/entities/session/api/verifyTwoFactorLogin', () => ({
  verifyTwoFactorLogin: mocks.verifyTwoFactorLogin,
}))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }))
vi.mock('@bitrate/ui-react', () => ({
  toast: { error: mocks.toastError, success: vi.fn<(message: string) => void>() },
}))

/** A cached answer unrelated to the session; finishing sign-in must leave it alone. */
const OTHER_KEY = ['library', 'liked']

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let client: QueryClient
let unmount: () => void = () => undefined

beforeEach(() => {
  client = createQueryClient()
  mocks.verifyTwoFactorLogin.mockResolvedValue(undefined)
  mocks.navigate.mockResolvedValue(undefined)
})

afterEach(() => {
  unmount()
  client.clear()
  for (const mock of Object.values(mocks)) mock.mockReset()
})

const Probe = ({ latest }: { latest: Latest }) => {
  latest.current = useTwoFactorForm()
  return null
}

const renderTwoFactorForm = async () => {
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
    if (!latest.current) throw new Error('useTwoFactorForm did not render')
    return latest.current
  }
}

const submitCode = async (read: () => TwoFactorState, code: string) => {
  await act(async () => {
    read().form.setValue('code', code)
  })
  await act(() => read().onSubmit())
}

describe('useTwoFactorForm', () => {
  it('starts with an empty code', async () => {
    const read = await renderTwoFactorForm()
    expect(read().form.getValues()).toEqual({ code: '' })
  })

  it('does not call the API for a malformed code', async () => {
    const read = await renderTwoFactorForm()
    await submitCode(read, '12ab')
    expect(mocks.verifyTwoFactorLogin).not.toHaveBeenCalled()
    expect(read().form.getFieldState('code').error?.message).toBe('auth.errors.code')
  })

  it('does not submit the untouched empty form', async () => {
    const read = await renderTwoFactorForm()
    await act(() => read().onSubmit())
    expect(mocks.verifyTwoFactorLogin).not.toHaveBeenCalled()
  })

  it('verifies the code, drops the cached session and opens the player', async () => {
    client.setQueryData(sessionQuery.queryKey, null)
    client.setQueryData(OTHER_KEY, [])
    const read = await renderTwoFactorForm()
    await submitCode(read, '123456')
    await vi.waitFor(() => expect(mocks.navigate).toHaveBeenCalledTimes(1))
    expect(mocks.verifyTwoFactorLogin).toHaveBeenCalledWith('123456')
    expect(mocks.navigate).toHaveBeenCalledWith({ href: ROUTES.home, replace: true })
    expect(client.getQueryState(sessionQuery.queryKey)?.isInvalidated).toBe(true)
    expect(client.getQueryState(OTHER_KEY)?.isInvalidated).toBe(false)
  })

  it('leaves a rejected code to the form instead of a toast', async () => {
    mocks.verifyTwoFactorLogin.mockRejectedValue(new Error('Invalid code'))
    const read = await renderTwoFactorForm()
    await submitCode(read, '123456')
    await vi.waitFor(() => expect(read().submit.isError).toBe(true))
    expect(mocks.toastError).not.toHaveBeenCalled()
    expect(mocks.navigate).not.toHaveBeenCalled()
  })
})
