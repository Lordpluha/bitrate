import { describe, expect, it } from 'vitest'

import { passwordSchema } from '@/shared/validation/password.validation'

const messagesFor = (value: string) => {
  const result = passwordSchema.safeParse(value)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('passwordSchema', () => {
  it('accepts a password with every required character class', () => {
    expect(messagesFor('Abcdefg1@')).toEqual([])
  })

  it('requires a lowercase letter', () => {
    expect(messagesFor('ABCDEFG1@')).toEqual(['validation.password.lowercase'])
  })

  it('requires an uppercase letter', () => {
    expect(messagesFor('abcdefg1@')).toEqual(['validation.password.uppercase'])
  })

  it('requires a digit', () => {
    expect(messagesFor('Abcdefgh@')).toEqual(['validation.password.number'])
  })

  it('requires a special character', () => {
    expect(messagesFor('Abcdefg12')).toEqual(['validation.password.special'])
  })
})
