import type { SelfUser } from '@/lib/auth/me-query'

import { useSession } from './use-session'

type MeResult = {
  isPending: boolean
  isError: boolean
  data: SelfUser | null | undefined
  refetch: jest.Mock
}

let mockMe: MeResult

jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual<typeof import('@tanstack/react-query')>('@tanstack/react-query'),
  useQuery: () => mockMe,
}))

const user: SelfUser = {
  id: 'u1',
  username: 'nova',
  createdAt: '2026-01-01T00:00:00.000Z',
  description: null,
  avatar: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
  email: 'nova@example.test',
  emailVerifiedAt: null,
  twoFactorEnabled: false,
  legalVersion: null,
  legalAcceptanceRequired: false,
}

const meResult = (state: Partial<MeResult>): MeResult => ({
  isPending: false,
  isError: false,
  data: undefined,
  refetch: jest.fn().mockResolvedValue(undefined),
  ...state,
})

describe('useSession', () => {
  it('is loading while the current user is unknown', () => {
    mockMe = meResult({ isPending: true })

    expect(useSession()).toEqual({ status: 'loading' })
  })

  it('reports an error with a retry that refetches the current user', () => {
    mockMe = meResult({ isError: true })

    const session = useSession()

    expect(session).toEqual({ status: 'error', retry: expect.any(Function) })
    if (session.status !== 'error') throw new Error('expected an error session')
    expect(mockMe.refetch).not.toHaveBeenCalled()
    session.retry()
    expect(mockMe.refetch).toHaveBeenCalledTimes(1)
  })

  it('is signed out when the API answers with no user', () => {
    mockMe = meResult({ data: null })

    expect(useSession()).toEqual({ status: 'signed-out' })
  })

  it('is signed in with the user the API returned', () => {
    mockMe = meResult({ data: user })

    expect(useSession()).toEqual({ status: 'signed-in', user })
  })
})
