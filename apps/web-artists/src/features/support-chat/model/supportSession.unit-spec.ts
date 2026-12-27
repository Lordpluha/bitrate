import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clearSupportSession,
  readSupportSession,
  saveSupportSession,
} from './supportSession'

const KEY = 'bitrate:support:artist'

const store = (value: unknown) =>
  sessionStorage.setItem(KEY, JSON.stringify(value))

afterEach(() => {
  vi.restoreAllMocks()
  sessionStorage.clear()
})

describe('readSupportSession', () => {
  it('finds nothing when no session was saved', () => {
    expect(readSupportSession('artist-1')).toBeUndefined()
  })

  it('reopens a saved session with its guest token for the same owner', () => {
    store({ id: 'conv-1', token: 'tok-1', owner: 'artist-1' })

    expect(readSupportSession('artist-1')).toEqual({
      id: 'conv-1',
      token: 'tok-1',
      owner: 'artist-1',
    })
  })

  it('reopens a session saved without a token', () => {
    store({ id: 'conv-1', owner: 'guest' })

    expect(readSupportSession('guest')).toEqual({
      id: 'conv-1',
      owner: 'guest',
    })
  })

  it('drops a token that is not a string', () => {
    store({ id: 'conv-1', token: 42, owner: 'artist-1' })

    expect(readSupportSession('artist-1')).toEqual({
      id: 'conv-1',
      owner: 'artist-1',
    })
  })

  it('never reopens a session for anyone else on this browser', () => {
    store({ id: 'conv-1', token: 'tok-1', owner: 'artist-1' })

    expect(readSupportSession('artist-2')).toBeUndefined()
  })

  it.each([
    ['a non-object value', 'conv-1'],
    ['a number', 7],
    ['an object without an id', { owner: 'artist-1' }],
    ['a non-string id', { id: 1, owner: 'artist-1' }],
    ['a session without an owner', { id: 'conv-1' }],
    ['an array', ['conv-1']],
  ])('ignores %s', (_label, value) => {
    store(value)

    expect(readSupportSession('artist-1')).toBeUndefined()
  })

  it('ignores a value that is not JSON', () => {
    sessionStorage.setItem(KEY, '{not json')

    expect(readSupportSession('artist-1')).toBeUndefined()
  })

  it('finds nothing when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(readSupportSession('artist-1')).toBeUndefined()
  })
})

describe('saveSupportSession', () => {
  it('keeps the session for a reload in this tab', () => {
    saveSupportSession({ id: 'conv-1', token: 'tok-1', owner: 'artist-1' })

    expect(readSupportSession('artist-1')).toEqual({
      id: 'conv-1',
      token: 'tok-1',
      owner: 'artist-1',
    })
  })

  it('does not throw when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'QuotaExceededError')
    })

    expect(() =>
      saveSupportSession({ id: 'conv-1', owner: 'artist-1' }),
    ).not.toThrow()
  })
})

describe('clearSupportSession', () => {
  it('forgets the saved session', () => {
    saveSupportSession({ id: 'conv-1', owner: 'artist-1' })

    clearSupportSession()

    expect(readSupportSession('artist-1')).toBeUndefined()
  })

  it('does not throw when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(() => clearSupportSession()).not.toThrow()
  })
})
