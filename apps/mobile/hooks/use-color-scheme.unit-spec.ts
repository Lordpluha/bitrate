import { useColorScheme } from './use-color-scheme'

/** What React Native reports; at runtime it can also be 'unspecified', outside its type. */
let mockSystemScheme: string | null = null

jest.mock('react-native', () => ({ useColorScheme: () => mockSystemScheme }))

describe('useColorScheme', () => {
  it.each(['light', 'dark'] as const)('passes the %s scheme through', (scheme) => {
    mockSystemScheme = scheme

    expect(useColorScheme()).toBe(scheme)
  })

  it.each(['unspecified', null])('treats an unset scheme (%p) as null', (scheme) => {
    mockSystemScheme = scheme

    expect(useColorScheme()).toBeNull()
  })
})
