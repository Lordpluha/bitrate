import { createHash, timingSafeEqual } from 'node:crypto'

/** A SHA-256 digest in unpadded base64url is always 43 characters (RFC 7636 §4.2). */
const S256_CHALLENGE = /^[A-Za-z0-9_-]{43}$/

/** 43–128 unreserved characters (RFC 7636 §4.1). */
const VERIFIER = /^[A-Za-z0-9._~-]{43,128}$/

/** Whether `value` can be an S256 code challenge. The plain method is not supported. */
export function isPkceChallenge(value: unknown): value is string {
  return typeof value === 'string' && S256_CHALLENGE.test(value)
}

/** Whether `value` can be a code verifier. */
export function isPkceVerifier(value: unknown): value is string {
  return typeof value === 'string' && VERIFIER.test(value)
}

/** A verifier and the challenge an app sent before it. */
export interface PkcePair {
  verifier: string
  challenge: string
}

/**
 * Whether the verifier hashes to the challenge under S256. The comparison runs in constant
 * time, so a caller learns nothing about how close a wrong verifier came.
 */
export function pkceMatches({ verifier, challenge }: PkcePair): boolean {
  const expected = Buffer.from(createHash('sha256').update(verifier).digest('base64url'))
  const given = Buffer.from(challenge)
  return expected.length === given.length && timingSafeEqual(expected, given)
}
