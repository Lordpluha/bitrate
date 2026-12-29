import { validateCode, validateEmail, validatePassword, validateUsername } from './validate-fields'

describe('auth field validation', () => {
  it('accepts a well-formed email and rejects others', () => {
    expect(validateEmail(' maya@bitrate.app ')).toBeNull()
    expect(validateEmail('maya@')).toBe('auth.validation.email')
    expect(validateEmail('')).toBe('auth.validation.email')
  })

  it('enforces the API password length of 6 to 32', () => {
    expect(validatePassword('12345')).toBe('auth.validation.password')
    expect(validatePassword('123456')).toBeNull()
    expect(validatePassword('x'.repeat(33))).toBe('auth.validation.password')
  })

  it('enforces the API username length of 3 to 20', () => {
    expect(validateUsername('ab')).toBe('auth.validation.username')
    expect(validateUsername('maya')).toBeNull()
    expect(validateUsername('x'.repeat(21))).toBe('auth.validation.username')
  })

  it('wants exactly six digits for a 2FA code', () => {
    expect(validateCode('123456')).toBeNull()
    expect(validateCode('12345')).toBe('auth.validation.code')
    expect(validateCode('12345a')).toBe('auth.validation.code')
  })

  it('rejects an email with text around the address', () => {
    expect(validateEmail('maya smith@bitrate.app')).toBe('auth.validation.email')
    expect(validateEmail('maya@bitrate.app extra')).toBe('auth.validation.email')
  })

  it('accepts the longest allowed password and username', () => {
    expect(validatePassword('x'.repeat(32))).toBeNull()
    expect(validateUsername('x'.repeat(20))).toBeNull()
  })

  it('measures a username without its surrounding spaces', () => {
    expect(validateUsername('  ab  ')).toBe('auth.validation.username')
    expect(validateUsername(` ${'x'.repeat(20)} `)).toBeNull()
  })

  it('rejects a 2FA code with extra characters and ignores surrounding spaces', () => {
    expect(validateCode('a123456')).toBe('auth.validation.code')
    expect(validateCode('1234567')).toBe('auth.validation.code')
    expect(validateCode(' 123456 ')).toBeNull()
  })
})
