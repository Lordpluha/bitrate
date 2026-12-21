import { createHmac } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import {
  createSignedStorageToken,
  createSignedStorageUrl,
  verifySignedStorageToken,
} from './signed-storage-token'

const SECRET = 's'.repeat(32)
const NOW_MS = 1_800_000_000_000
const NOW_S = NOW_MS / 1000

/** Signs an arbitrary data segment the way the module does, to forge well-signed payloads. */
function signRaw(data: string): string {
  return `${data}.${createHmac('sha256', SECRET).update(data).digest('base64url')}`
}

function signPayload(payload: object): string {
  return signRaw(Buffer.from(JSON.stringify(payload)).toString('base64url'))
}

describe('signed storage token', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW_MS })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('round-trips the key while the token is fresh', () => {
    const token = createSignedStorageToken('tracks/a.m4a', 60, SECRET)

    expect(verifySignedStorageToken(token, SECRET)).toBe('tracks/a.m4a')
  })

  it('embeds an expiry of now plus the lifetime, in seconds', () => {
    const [data = ''] = createSignedStorageToken('k', 60, SECRET).split('.')

    expect(JSON.parse(Buffer.from(data, 'base64url').toString())).toEqual({
      key: 'k',
      expires: NOW_S + 60,
    })
  })

  it('stops verifying once the lifetime has passed', () => {
    const token = createSignedStorageToken('k', 60, SECRET)

    jest.setSystemTime(NOW_MS + 61_000)

    expect(verifySignedStorageToken(token, SECRET)).toBeNull()
  })

  it('still verifies in the very second it expires', () => {
    expect(verifySignedStorageToken(signPayload({ key: 'k', expires: NOW_S }), SECRET)).toBe('k')
  })

  it('rejects a token signed with another secret', () => {
    const token = createSignedStorageToken('k', 60, 'o'.repeat(32))

    expect(verifySignedStorageToken(token, SECRET)).toBeNull()
  })

  it.each(['no-separator', '', '.signature-only'])('returns null for malformed %p', (token) => {
    expect(verifySignedStorageToken(token, SECRET)).toBeNull()
  })

  it.each([
    ['a non-string key', { key: 7, expires: NOW_S + 60 }],
    ['a non-numeric expiry', { key: 'k', expires: 'later' }],
    ['a missing key', { expires: NOW_S + 60 }],
  ])('returns null for a well-signed payload with %s', (_label, payload) => {
    expect(verifySignedStorageToken(signPayload(payload), SECRET)).toBeNull()
  })

  it('returns null for a well-signed segment that is not JSON', () => {
    const data = Buffer.from('not json').toString('base64url')

    expect(verifySignedStorageToken(signRaw(data), SECRET)).toBeNull()
  })

  it('builds the API storage route URL around an encoded token', () => {
    const url = createSignedStorageUrl('k', 60, SECRET, 'https://api.example')
    const token = decodeURIComponent(url.replace('https://api.example/api/v1/storage/objects/', ''))

    expect(verifySignedStorageToken(token, SECRET)).toBe('k')
  })
})
