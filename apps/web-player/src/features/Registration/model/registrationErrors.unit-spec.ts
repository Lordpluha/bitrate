import { describe, expect, it } from 'vitest'
import { collectRegistrationErrors } from './registrationErrors'

describe('collectRegistrationErrors', () => {
  it('lists every broken password rule once, in form order, ending with the terms', () => {
    expect(
      collectRegistrationErrors({
        acceptLegal: {
          message: 'You must accept the Terms of Use and Community Guidelines',
          type: 'custom',
        },
        password: {
          message: 'Password must be at least 8 characters',
          type: 'too_small',
          types: {
            custom: [
              'Password must include at least one uppercase letter',
              'Password must include at least one number',
            ],
            too_small: 'Password must be at least 8 characters',
          },
        },
      }),
    ).toEqual([
      'Password must be at least 8 characters',
      'Password must include at least one uppercase letter',
      'Password must include at least one number',
      'You must accept the Terms of Use and Community Guidelines',
    ])
  })

  it('keeps a single-message rule that differs from the headline message', () => {
    expect(
      collectRegistrationErrors({
        email: {
          message: 'Enter a valid email',
          type: 'invalid_string',
          types: { custom: 'This email is already taken' },
        },
      }),
    ).toEqual(['Enter a valid email', 'This email is already taken'])
  })

  it('skips a missing headline, empty messages and flag-only rules', () => {
    expect(
      collectRegistrationErrors({
        fullName: {
          type: 'custom',
          types: { custom: '', required: true, too_small: 'Name is too short' },
        },
      }),
    ).toEqual(['Name is too short'])
  })

  it('is empty when the form is valid', () => {
    expect(collectRegistrationErrors({})).toEqual([])
  })
})
