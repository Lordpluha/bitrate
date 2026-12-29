import { afterEach, describe, expect, it, vi } from 'vitest'

/** `SITE_URL` is read once at import, so each case loads a fresh module. */
const loadLegalUrl = async () => {
  vi.resetModules()
  const module = await import('./legalUrl')
  return module.legalUrl
}

afterEach(() => vi.unstubAllEnvs())

describe('legalUrl', () => {
  it('points at the configured website', async () => {
    vi.stubEnv('VITE_SITE_URL', 'https://bitrate.example')
    const legalUrl = await loadLegalUrl()
    expect(legalUrl('privacy')).toBe('https://bitrate.example/legal/privacy')
  })

  it('drops a trailing slash from the configured website', async () => {
    vi.stubEnv('VITE_SITE_URL', 'https://bitrate.example/')
    const legalUrl = await loadLegalUrl()
    expect(legalUrl('terms')).toBe('https://bitrate.example/legal/terms')
  })

  it('falls back to the local website', async () => {
    vi.stubEnv('VITE_SITE_URL', undefined)
    const legalUrl = await loadLegalUrl()
    expect(legalUrl('community')).toBe('http://bitrate.localhost/legal/community')
  })
})
