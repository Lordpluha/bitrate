import { describe, expect, it, vi } from 'vitest'
import { clearSupportSession, readSupportSession, saveSupportSession } from './support-session'

describe('support session', () => {
  it('gives the conversation back to the same owner only', () => {
    saveSupportSession('listener', { id: 'c1', token: 't1', owner: 'guest' })

    expect(readSupportSession('listener', 'guest')).toEqual({
      id: 'c1',
      token: 't1',
      owner: 'guest',
    })
    expect(readSupportSession('listener', 'user-1')).toBeUndefined()
  })

  it('keeps listener and artist conversations apart', () => {
    saveSupportSession('listener', { id: 'c1', owner: 'guest' })

    expect(readSupportSession('artist', 'guest')).toBeUndefined()
  })

  it('finds a conversation the apps saved before the chat moved out of them', () => {
    sessionStorage.setItem('bitrate:support:artist', '{"id":"c9","token":"t","owner":"guest"}')

    expect(readSupportSession('artist', 'guest')).toEqual({ id: 'c9', token: 't', owner: 'guest' })
  })

  it.each(['{', 'null', '1', '{"owner":"guest"}', '{"id":1,"owner":"guest"}', '{"id":"c1"}'])(
    'ignores a corrupt value: %s',
    (value) => {
      sessionStorage.setItem('bitrate:support:listener', value)

      expect(readSupportSession('listener', 'guest')).toBeUndefined()
    },
  )

  it('forgets a conversation', () => {
    saveSupportSession('listener', { id: 'c1', owner: 'guest' })
    clearSupportSession('listener')

    expect(readSupportSession('listener', 'guest')).toBeUndefined()
  })

  it('works without storage', () => {
    const blocked = vi.spyOn(globalThis, 'sessionStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(() => saveSupportSession('listener', { id: 'c1', owner: 'guest' })).not.toThrow()
    expect(readSupportSession('listener', 'guest')).toBeUndefined()
    expect(() => clearSupportSession('listener')).not.toThrow()
    blocked.mockRestore()
  })
})
