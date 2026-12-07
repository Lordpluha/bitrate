import { beforeEach, describe, expect, it } from 'vitest'
import { rememberSignInVerifier, takeSignInVerifier } from './pendingSocialSignIn'

describe('pending social sign-in', () => {
  beforeEach(() => sessionStorage.clear())

  it('hands the verifier back once', () => {
    rememberSignInVerifier('first')

    expect(takeSignInVerifier()).toBe('first')
    expect(takeSignInVerifier()).toBeNull()
  })

  it('keeps only the latest start', () => {
    rememberSignInVerifier('first')
    rememberSignInVerifier('second')

    expect(takeSignInVerifier()).toBe('second')
  })
})
