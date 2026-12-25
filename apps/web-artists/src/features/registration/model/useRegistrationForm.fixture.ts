import type { RegistrationFormData } from '../validation/RegistrationForm.validation'

/** A complete sign-up the form would submit once both steps are filled. */
export const signUpData = (
  overrides: Partial<RegistrationFormData> = {},
): RegistrationFormData => ({
  acceptArtistAgreement: true,
  acceptLegal: true,
  email: 'artist@bitrate.me',
  password: 'correct-horse-7',
  ...overrides,
})
