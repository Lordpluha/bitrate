import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  browserKeySystemAccess,
  keyIdsInitData,
  probeClearKeyCbcs,
  type RequestKeySystemAccess,
  startClearKeySession,
} from '../clearKey'

const KEY_ID = '0123456789abcdef0123456789abcdef'

/** A session whose CDM asks for a licence twice, as a renewal would. */
class TwiceAskingSession extends EventTarget {
  update = vi.fn(async (_licence: ArrayBuffer) => undefined)
  close = vi.fn(async () => undefined)
  generateRequest = vi.fn(async () => {
    queueMicrotask(() => {
      for (let count = 0; count < 2; count += 1) {
        const message = new Event('message') as Event & { message: ArrayBuffer }
        message.message = new ArrayBuffer(1)
        this.dispatchEvent(message)
      }
    })
  })
}

const decodeKids = (data: Uint8Array) => JSON.parse(Buffer.from(data).toString('utf8'))

describe('browserKeySystemAccess', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns the browser request bound to navigator', async () => {
    const access = { keySystem: 'org.w3.clearkey' }
    const requestMediaKeySystemAccess = vi.fn(async () => access)
    const fakeNavigator = { requestMediaKeySystemAccess }
    vi.stubGlobal('navigator', fakeNavigator)

    const request = browserKeySystemAccess()

    expect(request).toBeTypeOf('function')
    await expect(request?.('org.w3.clearkey', [])).resolves.toBe(access)
    expect(requestMediaKeySystemAccess.mock.contexts[0]).toBe(fakeNavigator)
  })

  it('returns undefined when the browser has no EME', () => {
    vi.stubGlobal('navigator', {})

    expect(browserKeySystemAccess()).toBeUndefined()
  })

  it('returns undefined outside a browser', () => {
    vi.stubGlobal('navigator', undefined)

    expect(browserKeySystemAccess()).toBeUndefined()
  })
})

describe('probeClearKeyCbcs configuration', () => {
  it('accepts keyids and cenc init data in temporary sessions', async () => {
    const request = vi.fn<RequestKeySystemAccess>(async () => ({}) as MediaKeySystemAccess)

    await probeClearKeyCbcs(request)

    const [config] = request.mock.calls[0]?.[1] ?? []
    expect(config?.initDataTypes).toEqual(['keyids', 'cenc'])
    expect(config?.sessionTypes).toEqual(['temporary'])
  })
})

describe('keyIdsInitData edge cases', () => {
  it('encodes an empty key id as one empty kid', () => {
    expect(decodeKids(keyIdsInitData(''))).toEqual({ kids: [''] })
  })
})

describe('startClearKeySession media keys', () => {
  it('creates the media keys again after a failed attempt', async () => {
    const session = new TwiceAskingSession()
    const keys = { createSession: vi.fn(() => session) }
    const access = {
      createMediaKeys: vi
        .fn()
        .mockRejectedValueOnce(new Error('CDM unavailable'))
        .mockResolvedValue(keys),
    }
    const media = { setMediaKeys: vi.fn(async () => undefined) }
    const input = {
      media: media as never,
      access: access as never,
      keyId: KEY_ID,
      requestLicense: vi.fn(async () => new ArrayBuffer(2)),
    }

    await expect(startClearKeySession(input)).rejects.toThrow('CDM unavailable')
    await expect(startClearKeySession(input)).resolves.toBe(session)
    expect(access.createMediaKeys).toHaveBeenCalledTimes(2)
  })

  it('answers only the first licence request of a session', async () => {
    const session = new TwiceAskingSession()
    const keys = { createSession: vi.fn(() => session) }
    const requestLicense = vi.fn(async () => new ArrayBuffer(2))

    await startClearKeySession({
      media: { setMediaKeys: vi.fn(async () => undefined) } as never,
      access: { createMediaKeys: vi.fn(async () => keys) } as never,
      keyId: KEY_ID,
      requestLicense,
    })
    await Promise.resolve()

    expect(requestLicense).toHaveBeenCalledTimes(1)
    expect(session.update).toHaveBeenCalledTimes(1)
  })
})
