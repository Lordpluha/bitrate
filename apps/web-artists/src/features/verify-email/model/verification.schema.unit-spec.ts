import { describe, expect, it } from 'vitest'
import { verificationSchema } from './verification.schema'

const email = 'artist@example.com'

function issuesFor(input: unknown) {
  const result = verificationSchema.safeParse(input)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('verificationSchema', () => {
  it('accepts an email with a six-digit code', () => {
    expect(verificationSchema.parse({ email, code: '123456' })).toEqual({
      email,
      code: '123456',
    })
  })

  it('rejects an invalid email', () => {
    expect(issuesFor({ email: 'not-an-email', code: '123456' })).toEqual([
      'auth.validation.emailInvalid',
    ])
  })

  it('requires both fields', () => {
    expect(verificationSchema.safeParse({}).success).toBe(false)
  })

  it.each([
    ['too short', '12345'],
    ['a single digit', '1'],
    ['extra leading characters', 'x123456'],
    ['extra trailing characters', '123456x'],
    ['seven digits', '1234567'],
    ['letters', 'abcdef'],
  ])('rejects a code with %s', (_case, code) => {
    expect(issuesFor({ email, code })).toEqual(['auth.verify.codeFormat'])
  })
})
