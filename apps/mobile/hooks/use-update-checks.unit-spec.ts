import { AppState, type AppStateStatus, type NativeEventSubscription } from 'react-native'

import { useUpdateChecks } from './use-update-checks'

type RecordedEffect = { run: () => (() => void) | undefined; deps: readonly unknown[] | undefined }
type AppStateListener = (state: AppStateStatus) => void

const mockEffects: RecordedEffect[] = []
const mockCheck = jest.fn()

jest.mock('react', () => ({
  ...jest.requireActual<typeof import('react')>('react'),
  useEffect: (run: () => (() => void) | undefined, deps?: readonly unknown[]) => {
    mockEffects.push({ run, deps })
  },
}))
jest.mock('@/lib/updates/update-store', () => ({ useUpdateStore: { getState: () => ({ check: mockCheck }) } }))

const SIX_HOURS = 6 * 60 * 60 * 1000
const LAUNCH = new Date('2026-12-05T10:00:00Z').getTime()

const remove = jest.fn()
let listener: AppStateListener | undefined

function mount(): () => void {
  useUpdateChecks()
  const cleanup = mockEffects[0]?.run()
  if (!cleanup) throw new Error('the effect returned no cleanup')
  return cleanup
}

function returnAt(offsetMs: number, state: AppStateStatus = 'active'): void {
  jest.setSystemTime(LAUNCH + offsetMs)
  listener?.(state)
}

describe('useUpdateChecks', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: LAUNCH })
    mockEffects.length = 0
    mockCheck.mockReset().mockResolvedValue(undefined)
    remove.mockReset()
    listener = undefined
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
      listener = handler
      const subscription: NativeEventSubscription = { remove }
      return subscription
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
    jest.useRealTimers()
  })

  it('subscribes once per mount', () => {
    useUpdateChecks()

    expect(mockEffects).toHaveLength(1)
    expect(mockEffects[0]?.deps).toEqual([])
  })

  it('checks in the background at launch', () => {
    mount()

    expect(mockCheck).toHaveBeenCalledTimes(1)
    expect(mockCheck).toHaveBeenCalledWith('background')
    expect(AppState.addEventListener).toHaveBeenCalledWith('change', expect.any(Function))
  })

  it('does not check again on returning before six hours have passed', () => {
    mount()

    returnAt(1)
    returnAt(SIX_HOURS - 1)

    expect(mockCheck).toHaveBeenCalledTimes(1)
  })

  it('checks again on returning once six hours have passed', () => {
    mount()

    returnAt(SIX_HOURS)

    expect(mockCheck).toHaveBeenCalledTimes(2)
    expect(mockCheck).toHaveBeenLastCalledWith('background')
  })

  it('counts the six hours from the latest check', () => {
    mount()
    returnAt(SIX_HOURS)

    returnAt(SIX_HOURS + 1)
    returnAt(2 * SIX_HOURS - 1)
    expect(mockCheck).toHaveBeenCalledTimes(2)

    returnAt(2 * SIX_HOURS)
    expect(mockCheck).toHaveBeenCalledTimes(3)
  })

  it('ignores app state changes other than becoming active', () => {
    mount()

    returnAt(SIX_HOURS, 'background')
    returnAt(SIX_HOURS, 'inactive')

    expect(mockCheck).toHaveBeenCalledTimes(1)
  })

  it('stops listening on unmount', () => {
    const cleanup = mount()
    expect(remove).not.toHaveBeenCalled()

    cleanup()

    expect(remove).toHaveBeenCalledTimes(1)
  })
})
