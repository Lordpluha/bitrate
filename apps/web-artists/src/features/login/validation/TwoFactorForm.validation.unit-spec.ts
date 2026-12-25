import { describe, expect, it } from 'vitest'
import { twoFactorFormSchema } from './TwoFactorForm.validation'

describe('twoFactorFormSchema', () => {
  it('accepts a six-digit code and keeps it', () => {
    const result = twoFactorFormSchema.safeParse({ code: '012345' })

    expect(result.success).toBe(true)
    expect(result.data).toEqual({ code: '012345' })
  })

  it('requires the code field', () => {
    expect(twoFactorFormSchema.safeParse({}).success).toBe(false)
  })

  it.each([
    ['too short', '12345'],
    ['a single digit', '1'],
    ['too long', '1234567'],
    ['digits after junk', 'x123456'],
    ['junk after digits', '123456x'],
    ['letters', 'abcdef'],
    ['empty', ''],
  ])('rejects a code that is %s with the format message', (_label, code) => {
    const result = twoFactorFormSchema.safeParse({ code })

    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe('auth.twoFactor.codeFormat')
  })
})
