import { z } from 'zod'
import type { MessageKey } from '@/shared/i18n/types'

/** The API's password rule: 6 to 32 characters. */
export const PASSWORD_MIN = 6
export const PASSWORD_MAX = 32

/** The API's username rule: 3 to 20 characters. */
export const USERNAME_MIN = 3
export const USERNAME_MAX = 20

/** A validation message as a translation key, checked by the compiler against the dictionary. */
const message = (key: MessageKey) => key

/** Field rules shared by every sign-in form; messages are translation keys. */
export const emailField = z.email(message('auth.errors.email'))
export const passwordField = z
  .string()
  .min(PASSWORD_MIN, message('auth.errors.password'))
  .max(PASSWORD_MAX, message('auth.errors.password'))
export const usernameField = z
  .string()
  .trim()
  .min(USERNAME_MIN, message('auth.errors.fullName'))
  .max(USERNAME_MAX, message('auth.errors.fullName'))
export const codeField = z.string().regex(/^\d{6}$/, message('auth.errors.code'))
export const acceptedField = z.boolean().refine(Boolean, message('auth.errors.acceptLegal'))
export const passwordsMatchMessage = message('auth.errors.passwordsMatch')
