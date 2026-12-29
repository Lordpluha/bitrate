import { renderHook } from './use-debounced-value.fixture'
import { useColorScheme } from './use-color-scheme.web'

/** What React Native reports; at runtime it can also be 'unspecified', outside its type. */
let mockSystemScheme: string | null = null

jest.mock('react', () => ({
  ...jest.requireActual<typeof import('react')>('react'),
  ...jest.requireActual<typeof import('./use-debounced-value.fixture')>('./use-debounced-value.fixture').fakeHooks,
}))
jest.mock('react-native', () => ({ useColorScheme: () => mockSystemScheme }))

const render = () => renderHook(() => useColorScheme(), undefined)

describe('useColorScheme (web)', () => {
  it('renders light before hydration, whatever the system says', () => {
    mockSystemScheme = 'dark'

    expect(render().history[0]).toBe('light')
  })

  it.each(['light', 'dark'] as const)('reports the %s system scheme once hydrated', (scheme) => {
    mockSystemScheme = scheme

    expect(render().current).toBe(scheme)
  })

  it.each(['unspecified', null])('reports an unset scheme (%p) as null once hydrated', (scheme) => {
    mockSystemScheme = scheme

    expect(render().current).toBeNull()
  })
})
