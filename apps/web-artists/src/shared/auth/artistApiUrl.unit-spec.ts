import { afterEach, describe, expect, it, vi } from 'vitest'
import { getArtistApiUrl } from './artistApiUrl'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('artist API URL', () => {
  it('prefers the server-only internal address over the public one', () => {
    vi.stubEnv('API_URL', 'http://api.internal:3000')
    vi.stubEnv('VITE_API_URL', 'https://api.bitrate.test')
    expect(getArtistApiUrl()).toBe('http://api.internal:3000')
  })

  it('falls back to the public address when no internal one is set', () => {
    vi.stubEnv('API_URL', '')
    vi.stubEnv('VITE_API_URL', 'https://api.bitrate.test')
    expect(getArtistApiUrl()).toBe('https://api.bitrate.test')
  })

  it('uses the local API when neither address is configured', () => {
    vi.stubEnv('API_URL', '')
    vi.stubEnv('VITE_API_URL', '')
    expect(getArtistApiUrl()).toBe('http://localhost:3000')
  })
})
