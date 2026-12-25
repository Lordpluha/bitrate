import { afterEach, describe, expect, it, vi } from 'vitest'
import { getSiteUrl, resolveSiteUrl } from './site'

describe('resolveSiteUrl outside production', () => {
  it('accepts a plain HTTP or localhost origin', () => {
    expect(resolveSiteUrl('http://player.test', 'development')).toBe(
      'http://player.test',
    )
    expect(resolveSiteUrl('https://localhost:3001', 'development')).toBe(
      'https://localhost:3001',
    )
  })
})

describe('resolveSiteUrl in production', () => {
  it.each(['https://localhost', 'https://127.0.0.1:3001'])(
    'rejects the loopback origin %s',
    (url) => {
      expect(() => resolveSiteUrl(url, 'production')).toThrow(
        'cannot point to localhost',
      )
    },
  )
})

describe('resolveSiteUrl origin shape', () => {
  it.each([
    'https://player.example.com/app',
    'https://player.example.com/?ref=1',
    'https://player.example.com/#top',
  ])('rejects %s, which is more than an origin', (url) => {
    expect(() => resolveSiteUrl(url, 'production')).toThrow('must be an origin')
  })
})

describe('getSiteUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('applies the deployment rules when the deploy build asks for them', () => {
    vi.stubEnv('ENFORCE_DEPLOY_ENV', '1')
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '')

    expect(() => getSiteUrl()).toThrow('is required in production')
  })

  it('keeps the local fallback for a production build that is not deployed', () => {
    vi.stubEnv('ENFORCE_DEPLOY_ENV', '')
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '')

    expect(getSiteUrl()).toBe('http://localhost:3001')
  })
})
