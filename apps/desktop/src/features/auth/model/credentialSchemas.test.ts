import { describe, expect, it } from 'vitest'
import type { ZodType } from 'zod'
import {
  acceptedField,
  codeField,
  emailField,
  passwordField,
  passwordsMatchMessage,
  usernameField,
} from './credentialSchemas'

/** The first validation message for a value, or undefined when the value passes. */
const errorOf = (field: ZodType, value: unknown) => field.safeParse(value).error?.issues[0]?.message

describe('passwordField', () => {
  it.each(['a'.repeat(6), 'a'.repeat(7), 'a'.repeat(32)])('accepts %s', (value) => {
    expect(passwordField.safeParse(value).success).toBe(true)
  })

  it.each(['a'.repeat(5), 'a'.repeat(33)])('rejects %s with the password message key', (value) => {
    expect(errorOf(passwordField, value)).toBe('auth.errors.password')
  })
})

describe('usernameField', () => {
  it.each(['abc', 'a'.repeat(4), 'a'.repeat(20)])('accepts %s', (value) => {
    expect(usernameField.safeParse(value).success).toBe(true)
  })

  it.each(['ab', 'a'.repeat(21)])('rejects %s with the full name message key', (value) => {
    expect(errorOf(usernameField, value)).toBe('auth.errors.fullName')
  })

  it('trims surrounding spaces before checking the length', () => {
    expect(errorOf(usernameField, '   ab   ')).toBe('auth.errors.fullName')
    expect(usernameField.parse('  Ada  ')).toBe('Ada')
  })
})

describe('codeField', () => {
  it('accepts exactly six digits', () => {
    expect(codeField.safeParse('123456').success).toBe(true)
  })

  it.each(['1', '12345', '1234567', 'a123456', '123456a', 'abcdef'])(
    'rejects %s with the code message key',
    (value) => {
      expect(errorOf(codeField, value)).toBe('auth.errors.code')
    },
  )
})

describe('emailField and acceptedField', () => {
  it('reports translation keys, not default texts', () => {
    expect(errorOf(emailField, 'not-an-email')).toBe('auth.errors.email')
    expect(errorOf(acceptedField, false)).toBe('auth.errors.acceptLegal')
    expect(acceptedField.safeParse(true).success).toBe(true)
    expect(passwordsMatchMessage).toBe('auth.errors.passwordsMatch')
  })
})
