import { QueryClient } from '@tanstack/react-query'

import { sessionEvents } from '@/lib/api/session-events'
import { ME_QUERY_KEY } from '@/lib/auth/me-query'

import { useSessionExpiry } from './use-session-expiry'

type Cleanup = () => void
type RecordedEffect = { run: () => Cleanup | void; deps: readonly unknown[] | undefined }

const mockEffects: RecordedEffect[] = []
const mockStop = jest.fn()
let mockQueryClient: QueryClient

jest.mock('react', () => ({
  ...jest.requireActual<typeof import('react')>('react'),
  useEffect: (run: () => Cleanup | void, deps?: readonly unknown[]) => {
    mockEffects.push({ run, deps })
  },
}))
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual<typeof import('@tanstack/react-query')>('@tanstack/react-query'),
  useQueryClient: () => mockQueryClient,
}))
jest.mock('@/lib/player/player-store', () => ({ usePlayerStore: { getState: () => ({ stop: mockStop }) } }))

const FEED_KEY = ['catalog', 'feed']
const cleanups: Cleanup[] = []

function mount(): void {
  useSessionExpiry()
  for (const effect of mockEffects) {
    const cleanup = effect.run()
    if (cleanup) cleanups.push(cleanup)
  }
}

describe('useSessionExpiry', () => {
  beforeEach(() => {
    mockEffects.length = 0
    mockStop.mockClear()
    mockQueryClient = new QueryClient()
    mockQueryClient.setQueryData(ME_QUERY_KEY, { id: 'u1' })
    mockQueryClient.setQueryData(FEED_KEY, ['private'])
  })

  afterEach(() => {
    for (const cleanup of cleanups.splice(0)) cleanup()
    mockQueryClient.clear()
  })

  it('does nothing until the session expires', () => {
    mount()

    expect(mockStop).not.toHaveBeenCalled()
    expect(mockQueryClient.getQueryData(FEED_KEY)).toEqual(['private'])
  })

  it('stops playback when the session expires', () => {
    mount()
    sessionEvents.emitExpired()

    expect(mockStop).toHaveBeenCalledTimes(1)
  })

  it('drops cached private data when the session expires', () => {
    mount()
    sessionEvents.emitExpired()

    expect(mockQueryClient.getQueryCache().find({ queryKey: FEED_KEY })).toBeUndefined()
  })

  it('keeps the current-user query and marks the listener signed out', () => {
    const meQuery = mockQueryClient.getQueryCache().find({ queryKey: ME_QUERY_KEY })
    mount()
    sessionEvents.emitExpired()

    expect(mockQueryClient.getQueryCache().find({ queryKey: ME_QUERY_KEY })).toBe(meQuery)
    expect(mockQueryClient.getQueryData(ME_QUERY_KEY)).toBeNull()
  })

  it('stops listening once unmounted', () => {
    mount()
    for (const cleanup of cleanups.splice(0)) cleanup()
    sessionEvents.emitExpired()

    expect(mockStop).not.toHaveBeenCalled()
  })

  it('subscribes again when the query client changes', () => {
    useSessionExpiry()

    expect(mockEffects[0]?.deps).toEqual([mockQueryClient])
  })
})
