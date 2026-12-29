import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { queryClient } from '@/shared/api/queryClient'
import { notifySessionExpired } from '@/shared/api/sessionExpiry'
import { ROUTES } from '@/shared/config/routes'
import { router } from '../router/router'
import { useSessionExpiryRedirect } from './useSessionExpiryRedirect'

type FakeRouter = {
  state: { location: { pathname: string } }
  navigate: (options: { href: string; replace: boolean }) => Promise<void>
}

vi.mock('../router/router', () => {
  const fake: FakeRouter = {
    state: { location: { pathname: '/main' } },
    navigate: () => Promise.resolve(),
  }
  return { router: fake }
})

vi.mock('@/shared/api/queryClient', async () => {
  const { QueryClient } = await import('@tanstack/react-query')
  return { queryClient: new QueryClient() }
})

vi.mock('@/entities/session/api/sessionQuery', () => ({
  sessionQuery: { queryKey: ['session', 'me'] },
}))

const SESSION_KEY = ['session', 'me']

const Probe = () => {
  useSessionExpiryRedirect()
  return null
}

let root: Root | undefined

const mount = (pathname: string) => {
  router.state.location.pathname = pathname
  root = createRoot(document.createElement('div'))
  act(() => root?.render(createElement(Probe)))
}

const unmount = () => {
  act(() => root?.unmount())
  root = undefined
}

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
  queryClient.setQueryData(SESSION_KEY, { id: 'u1' })
})

afterEach(() => {
  unmount()
  queryClient.clear()
})

describe('useSessionExpiryRedirect', () => {
  it('forgets the listener and shows login when the session expires mid-use', () => {
    const navigate = vi.spyOn(router, 'navigate')
    mount(ROUTES.library)
    notifySessionExpired()
    expect(queryClient.getQueryData(SESSION_KEY)).toBeNull()
    expect(navigate).toHaveBeenCalledExactlyOnceWith({ href: ROUTES.login, replace: true })
  })

  it('stays on an auth screen the listener is already on', () => {
    const navigate = vi.spyOn(router, 'navigate')
    mount(ROUTES.login)
    notifySessionExpired()
    expect(queryClient.getQueryData(SESSION_KEY)).toBeNull()
    expect(navigate).not.toHaveBeenCalled()
  })

  it('stops listening once the app unmounts', () => {
    const navigate = vi.spyOn(router, 'navigate')
    mount(ROUTES.home)
    unmount()
    notifySessionExpired()
    expect(queryClient.getQueryData(SESSION_KEY)).toEqual({ id: 'u1' })
    expect(navigate).not.toHaveBeenCalled()
  })
})
