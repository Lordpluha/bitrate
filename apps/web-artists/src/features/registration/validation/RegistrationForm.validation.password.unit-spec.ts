import { describe, expect, it } from 'vitest'
import { registrationSchema } from './RegistrationForm.validation'

const complete = {
  acceptArtistAgreement: true,
  acceptLegal: true,
  email: 'artist@bitrate.me',
}

/** Issues the registration form shows, as message and field path. */
function issuesFor(password: string) {
  const result = registrationSchema.safeParse({ ...complete, password })
  return (result.error?.issues ?? []).map(({ message, path }) => ({
    message,
    path,
  }))
}

describe('registrationSchema password rules', () => {
  it('accepts a password of exactly ten characters', () => {
    expect(issuesFor('abcdefgh1!')).toEqual([])
  })

  it('reports a password without a letter under the password field', () => {
    expect(issuesFor('1234567890')).toEqual([
      { message: 'auth.validation.passwordLetter', path: ['password'] },
    ])
  })

  it('reports a password with neither digit nor symbol under the password field', () => {
    expect(issuesFor('abcdefghijkl')).toEqual([
      { message: 'auth.validation.passwordNumberOrSymbol', path: ['password'] },
    ])
  })

  it('accepts a symbol in place of a digit', () => {
    expect(issuesFor('abcdefghij!')).toEqual([])
  })
})
