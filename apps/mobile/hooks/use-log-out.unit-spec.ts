import { QueryClient, useMutation } from '@tanstack/react-query'

import { logOut } from '@/lib/auth/log-out'
import { ME_QUERY_KEY } from '@/lib/auth/me-query'

import { useLogOut } from './use-log-out'

const mockStop = jest.fn()
let mockQueryClient: QueryClient

jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual<typeof import('@tanstack/react-query')>('@tanstack/react-query'),
  useQueryClient: () => mockQueryClient,
  useMutation: jest.fn(),
}))
jest.mock('@/lib/auth/log-out', () => ({ logOut: jest.fn() }))
jest.mock('@/lib/player/player-store', () => ({ usePlayerStore: { getState: () => ({ stop: mockStop }) } }))

const logOutCall = jest.mocked(logOut)
const FEED_KEY = ['catalog', 'feed']

/** Runs the mutation `useLogOut` configures, the way `mutate()` would. */
async function runLogOut(): Promise<void> {
  useLogOut()
  const [options] = jest.mocked(useMutation).mock.calls[0]
  await mockQueryClient.getMutationCache().build(mockQueryClient, options).execute(undefined)
}

describe('useLogOut', () => {
  beforeEach(() => {
    mockQueryClient = new QueryClient()
    mockQueryClient.setQueryData(ME_QUERY_KEY, { id: 'u1' })
    mockQueryClient.setQueryData(FEED_KEY, ['private'])
    logOutCall.mockResolvedValue(undefined)
  })

  afterEach(() => {
    mockQueryClient.clear()
    jest.clearAllMocks()
  })

  it('tells the API about the logout', async () => {
    await runLogOut()

    expect(logOutCall).toHaveBeenCalledTimes(1)
  })

  it('stops playback', async () => {
    await runLogOut()

    expect(mockStop).toHaveBeenCalledTimes(1)
  })

  it('marks the session as signed out without dropping its query', async () => {
    await runLogOut()

    expect(mockQueryClient.getQueryCache().find({ queryKey: ME_QUERY_KEY })).toBeDefined()
    expect(mockQueryClient.getQueryData(ME_QUERY_KEY)).toBeNull()
  })

  it('forgets every other cached response', async () => {
    await runLogOut()

    expect(mockQueryClient.getQueryCache().find({ queryKey: FEED_KEY })).toBeUndefined()
  })

  it('still clears the local session when the API call fails', async () => {
    logOutCall.mockRejectedValue(new Error('offline'))

    await expect(runLogOut()).rejects.toThrow('offline')

    expect(mockStop).toHaveBeenCalledTimes(1)
    expect(mockQueryClient.getQueryData(ME_QUERY_KEY)).toBeNull()
    expect(mockQueryClient.getQueryCache().find({ queryKey: FEED_KEY })).toBeUndefined()
  })
})
