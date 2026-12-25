import { describe, expect, it } from 'vitest'

import { fullNameSchema } from '@/shared/validation/name.validation'

const messagesFor = (value: string) => {
  const result = fullNameSchema.safeParse(value)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('fullNameSchema', () => {
  it('accepts a name made only of letters and spaces', () => {
    expect(fullNameSchema.safeParse('John Smith').success).toBe(true)
  })

  it('rejects a name that starts with a non-letter', () => {
    expect(messagesFor('1John')).toEqual(['validation.name.letters'])
  })

  it('rejects a name that ends with a non-letter', () => {
    expect(messagesFor('John1')).toEqual(['validation.name.letters'])
  })
})
