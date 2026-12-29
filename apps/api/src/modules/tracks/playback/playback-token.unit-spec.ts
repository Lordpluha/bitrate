import { createHmac } from 'node:crypto'
import { createSignedStorageToken } from '@infra/storage/signed-storage-token'
import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { createPlaybackToken, verifyPlaybackToken } from './playback-token'

const SECRET = 'test-secret-at-least-32-characters-long'
const claims = { sessionId: 'session-1', userId: 'user-1', trackId: 'track-1' }
const NOW = new Date('2026-10-30T12:00:00Z')
const NOW_SECONDS = Math.floor(NOW.getTime() / 1000)

/** Signs an arbitrary payload text the way the issuer does, to probe payload validation. */
const signRaw = (json: string) => {
  const data = Buffer.from(json).toString('base64url')
  const signature = createHmac('sha256', SECRET)
    .update(`bitrate-playback.v1.${data}`)
    .digest('base64url')
  return `${data}.${signature}`
}
const validPayload = { sid: 'session-1', uid: 'user-1', tid: 'track-1', exp: NOW_SECONDS + 60 }

describe('playback token', () => {
  afterEach(() => {
    jest.useRealTimers()
  })

  it('round-trips its claims until it expires', () => {
    const token = createPlaybackToken({ ...claims, expiresInSeconds: 60 }, SECRET)

    expect(verifyPlaybackToken(token, SECRET)).toMatchObject(claims)
  })

  it('refuses a token past its expiry', () => {
    jest.useFakeTimers({ now: new Date('2026-10-30T12:00:00Z') })
    const token = createPlaybackToken({ ...claims, expiresInSeconds: 60 }, SECRET)

    jest.setSystemTime(new Date('2026-10-30T12:01:01Z'))

    expect(verifyPlaybackToken(token, SECRET)).toBeNull()
  })

  it('refuses a token whose claims were edited', () => {
    const token = createPlaybackToken({ ...claims, expiresInSeconds: 60 }, SECRET)
    const [data, signature] = token.split('.')
    const forged = Buffer.from(
      JSON.stringify({
        ...JSON.parse(Buffer.from(data ?? '', 'base64url').toString()),
        tid: 'track-2',
      }),
    ).toString('base64url')

    expect(verifyPlaybackToken(`${forged}.${signature}`, SECRET)).toBeNull()
  })

  it('refuses a token signed with another secret', () => {
    const token = createPlaybackToken(
      { ...claims, expiresInSeconds: 60 },
      'another-secret-of-32-characters!!',
    )

    expect(verifyPlaybackToken(token, SECRET)).toBeNull()
  })

  it('refuses a storage token signed with the same secret', () => {
    const storageToken = createSignedStorageToken('tracks/track-1/cmaf/128.m4a', 60, SECRET)

    expect(verifyPlaybackToken(storageToken, SECRET)).toBeNull()
  })

  it.each(['', 'garbage', 'a.b.c', '.'])('refuses the malformed token %p', (token) => {
    expect(verifyPlaybackToken(token, SECRET)).toBeNull()
  })

  it('refuses a token that expires at this very second', () => {
    jest.useFakeTimers({ now: NOW })
    const token = createPlaybackToken({ ...claims, expiresInSeconds: 0 }, SECRET)

    expect(verifyPlaybackToken(token, SECRET)).toBeNull()
  })

  it('refuses a valid token with an extra segment appended', () => {
    const token = createPlaybackToken({ ...claims, expiresInSeconds: 60 }, SECRET)

    expect(verifyPlaybackToken(`${token}.extra`, SECRET)).toBeNull()
  })

  it('accepts a correctly signed payload and reports its expiry', () => {
    jest.useFakeTimers({ now: NOW })

    expect(verifyPlaybackToken(signRaw(JSON.stringify(validPayload)), SECRET)).toEqual({
      ...claims,
      expiresAt: NOW_SECONDS + 60,
    })
  })

  it.each(['null', '"text"', '42', 'not json'])(
    'refuses a correctly signed non-object payload %p',
    (json) => {
      expect(verifyPlaybackToken(signRaw(json), SECRET)).toBeNull()
    },
  )

  it.each([
    ['sid', { sid: 7 }],
    ['uid', { uid: 7 }],
    ['tid', { tid: 7 }],
    ['exp (string)', { exp: String(NOW_SECONDS + 60) }],
    ['exp (fraction)', { exp: NOW_SECONDS + 60.5 }],
  ])('refuses a correctly signed payload with an invalid %s', (_field, override) => {
    jest.useFakeTimers({ now: NOW })
    const token = signRaw(JSON.stringify({ ...validPayload, ...override }))

    expect(verifyPlaybackToken(token, SECRET)).toBeNull()
  })
})
