import { describe, expect, it } from '@jest/globals'
import { allowedOrigins, connectionsConfig } from './connections'

const env = {
  USER_WEB_HOST: 'https://bitrate.example',
  ARTIST_WEB_HOST: 'https://artists.bitrate.example',
  ADMIN_WEB_HOST: 'https://admin.bitrate.example',
}

const configured = (origins: ReturnType<typeof allowedOrigins>) =>
  origins.filter((origin): origin is string => typeof origin === 'string')

const allows = (origins: ReturnType<typeof allowedOrigins>, origin: string) =>
  origins.some((allowed) =>
    typeof allowed === 'string' ? allowed === origin : allowed.test(origin),
  )

describe('allowedOrigins (#458)', () => {
  it('lets the player and the artists portal call the public API, not the operator panel', () => {
    expect(configured(allowedOrigins('public', env))).toEqual([
      'https://bitrate.example',
      'https://artists.bitrate.example',
    ])
  })

  it('lets only the operator panel call the operator API', () => {
    expect(configured(allowedOrigins('admin', env))).toEqual(['https://admin.bitrate.example'])
  })

  it('has no configured origin for the operator API while ADMIN_WEB_HOST is unset', () => {
    expect(configured(allowedOrigins('admin', { WEB_HOST: 'https://bitrate.example' }))).toEqual([])
  })

  it('keeps accepting any localhost port in development on both surfaces', () => {
    expect(allows(allowedOrigins('public', env), 'http://localhost:3001')).toBe(true)
    expect(allows(allowedOrigins('admin', env), 'http://localhost:3005')).toBe(true)
  })

  it('accepts localhost without a port', () => {
    expect(allows(allowedOrigins('public', env), 'http://localhost')).toBe(true)
  })

  it('rejects origins that only contain a localhost address', () => {
    const origins = allowedOrigins('public', env)

    expect(allows(origins, 'http://evil.example/http://localhost:3000')).toBe(false)
    expect(allows(origins, 'http://localhost:3000.evil.example')).toBe(false)
  })

  it('lists no empty origin when ADMIN_WEB_HOST is unset', () => {
    const origins = allowedOrigins('admin', { WEB_HOST: 'https://bitrate.example' })

    expect(origins).not.toContain(undefined)
    expect(origins).toHaveLength(1)
  })
})

describe('connectionsConfig CORS', () => {
  it('exposes Retry-After so a paced player waits instead of retrying at once', () => {
    const { http } = connectionsConfig()
    expect(http.public.exposedHeaders).toContain('Retry-After')
    expect(http.admin.exposedHeaders).toContain('Retry-After')
  })

  it('lets browsers send credentialed requests with the methods and headers the apps use', () => {
    const { http } = connectionsConfig()

    for (const cors of [http.public, http.admin]) {
      expect(cors.credentials).toBe(true)
      expect(cors.preflightContinue).toBe(false)
      expect(cors.methods).toEqual(expect.arrayContaining(['GET', 'POST', 'PATCH', 'DELETE']))
      expect(cors.allowedHeaders).toEqual(
        expect.arrayContaining(['Content-Type', 'Authorization', 'Range', 'X-Artist-Account']),
      )
    }
  })
})
