import { createHash } from 'node:crypto'
import { describe, expect, it } from '@jest/globals'
import { isPkceChallenge, isPkceVerifier, pkceMatches } from './pkce'

/** RFC 7636 appendix B. */
const RFC_VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'
const RFC_CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'

describe('PKCE', () => {
  it('matches the S256 challenge of RFC 7636', () => {
    expect(pkceMatches({ verifier: RFC_VERIFIER, challenge: RFC_CHALLENGE })).toBe(true)
  })

  it('refuses a verifier that does not hash to the challenge', () => {
    const other = `${RFC_VERIFIER.slice(0, -1)}A`
    expect(pkceMatches({ verifier: other, challenge: RFC_CHALLENGE })).toBe(false)
  })

  it('refuses a challenge that is the verifier itself (the plain method)', () => {
    expect(pkceMatches({ verifier: RFC_VERIFIER, challenge: RFC_VERIFIER })).toBe(false)
  })

  it('accepts only a 43-character base64url S256 challenge', () => {
    expect(isPkceChallenge(RFC_CHALLENGE)).toBe(true)
    const padded = createHash('sha256').update(RFC_VERIFIER).digest('base64')
    expect(isPkceChallenge(padded)).toBe(false)
    expect(isPkceChallenge('short')).toBe(false)
    expect(isPkceChallenge(undefined)).toBe(false)
  })

  it('refuses a challenge or verifier that is not a string', () => {
    expect(isPkceChallenge(43)).toBe(false)
    expect(isPkceChallenge({ length: 43 })).toBe(false)
    expect(isPkceVerifier(['a'.repeat(43)])).toBe(false)
    expect(isPkceVerifier(null)).toBe(false)
  })

  it('refuses a challenge with anything before or after it', () => {
    expect(isPkceChallenge(`a${RFC_CHALLENGE}`)).toBe(false)
    expect(isPkceChallenge(`${RFC_CHALLENGE}a`)).toBe(false)
    expect(isPkceChallenge(`${RFC_CHALLENGE.slice(0, 42)}!`)).toBe(false)
    expect(isPkceVerifier(`!${'a'.repeat(43)}`)).toBe(false)
    expect(isPkceVerifier(`${'a'.repeat(43)}!`)).toBe(false)
  })

  it('refuses a challenge of another length instead of throwing', () => {
    expect(pkceMatches({ verifier: RFC_VERIFIER, challenge: RFC_CHALLENGE.slice(0, 42) })).toBe(
      false,
    )
    expect(pkceMatches({ verifier: RFC_VERIFIER, challenge: `${RFC_CHALLENGE}A` })).toBe(false)
  })

  it('accepts a verifier of 43 to 128 unreserved characters', () => {
    expect(isPkceVerifier(RFC_VERIFIER)).toBe(true)
    expect(isPkceVerifier('a'.repeat(128))).toBe(true)
    expect(isPkceVerifier('a'.repeat(42))).toBe(false)
    expect(isPkceVerifier('a'.repeat(129))).toBe(false)
    expect(isPkceVerifier(`${'a'.repeat(42)}/`)).toBe(false)
  })
})
