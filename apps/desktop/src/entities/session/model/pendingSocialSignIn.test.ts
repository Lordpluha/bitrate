import { beforeEach, describe, expect, it, vi } from 'vitest'
import { rememberSignInVerifier, takeSignInVerifier } from './pendingSocialSignIn'

describe('pending social sign-in', () => {
  beforeEach(() => sessionStorage.clear())

  it('hands the verifier back once', () => {
    rememberSignInVerifier('first')

    expect(takeSignInVerifier()).toBe('first')
    expect(takeSignInVerifier()).toBeNull()
  })

  it('survives blocked storage: nothing is kept, so the callback reports an expired sign-in', () => {
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError')
    }
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)

    expect(() => rememberSignInVerifier('first')).not.toThrow()
    expect(takeSignInVerifier()).toBeNull()

    set.mockRestore()
    get.mockRestore()
  })

  it('keeps only the latest start', () => {
    rememberSignInVerifier('first')
    rememberSignInVerifier('second')

    expect(takeSignInVerifier()).toBe('second')
  })
})
