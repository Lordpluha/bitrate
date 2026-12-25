import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clearSupportSession,
  readSupportSession,
  saveSupportSession,
} from './supportSession'

const KEY = 'bitrate:support:listener'

const store = (value: unknown): void => {
  sessionStorage.setItem(KEY, JSON.stringify(value))
}

afterEach(() => {
  vi.restoreAllMocks()
  sessionStorage.clear()
})

describe('readSupportSession', () => {
  it('returns nothing when no session was saved', () => {
    expect(readSupportSession({ owner: 'guest' })).toBeUndefined()
  })

  it('returns a guest session with its token', () => {
    store({ id: 's1', owner: 'guest', token: 'tok' })

    expect(readSupportSession({ owner: 'guest' })).toEqual({
      id: 's1',
      owner: 'guest',
      token: 'tok',
    })
  })

  it('returns a signed-in session without a token key', () => {
    store({ id: 's1', owner: 'u1' })

    const session = readSupportSession({ owner: 'u1' })

    expect(session).toEqual({ id: 's1', owner: 'u1' })
    expect(session).not.toHaveProperty('token')
  })

  it('drops a token that is not a string', () => {
    store({ id: 's1', owner: 'u1', token: 42 })

    const session = readSupportSession({ owner: 'u1' })

    expect(session).toEqual({ id: 's1', owner: 'u1' })
    expect(session).not.toHaveProperty('token')
  })

  it('drops an empty token', () => {
    store({ id: 's1', owner: 'u1', token: '' })

    expect(readSupportSession({ owner: 'u1' })).not.toHaveProperty('token')
  })

  it('never reopens a session for another owner', () => {
    store({ id: 's1', owner: 'u1', token: 'tok' })

    expect(readSupportSession({ owner: 'guest' })).toBeUndefined()
  })

  it.each([
    ['a number', 5],
    ['a string', 'text'],
    ['an array without fields', []],
    ['an object without id', { owner: 'u1' }],
    ['an object without owner', { id: 's1' }],
    ['a non-string id', { id: 7, owner: 'u1' }],
  ])('returns nothing for %s', (_label, value) => {
    store(value)

    expect(readSupportSession({ owner: 'u1' })).toBeUndefined()
  })

  it('returns nothing for a corrupt value', () => {
    sessionStorage.setItem(KEY, '{not json')

    expect(readSupportSession({ owner: 'u1' })).toBeUndefined()
  })

  it('returns nothing when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    expect(readSupportSession({ owner: 'u1' })).toBeUndefined()
  })
})

describe('saveSupportSession', () => {
  it('keeps the session for the next read by the same owner', () => {
    saveSupportSession({ session: { id: 's1', owner: 'guest', token: 't' } })

    expect(readSupportSession({ owner: 'guest' })).toEqual({
      id: 's1',
      owner: 'guest',
      token: 't',
    })
  })

  it('does not throw when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    expect(() =>
      saveSupportSession({ session: { id: 's1', owner: 'u1' } }),
    ).not.toThrow()
  })
})

describe('clearSupportSession', () => {
  it('forgets the saved session', () => {
    saveSupportSession({ session: { id: 's1', owner: 'u1' } })

    clearSupportSession()

    expect(readSupportSession({ owner: 'u1' })).toBeUndefined()
  })

  it('does not throw when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    expect(() => clearSupportSession()).not.toThrow()
  })
})
