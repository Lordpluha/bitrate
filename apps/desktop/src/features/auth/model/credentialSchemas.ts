import { z } from 'zod'

/** The API's password rule: 6 to 32 characters. */
export const PASSWORD_MIN = 6
export const PASSWORD_MAX = 32

/** The API's username rule: 3 to 20 characters. */
export const USERNAME_MIN = 3
export const USERNAME_MAX = 20

/** Field rules shared by every sign-in form; messages are translation keys. */
export const emailField = z.email('auth.errors.email')
export const passwordField = z
  .string()
  .min(PASSWORD_MIN, 'auth.errors.password')
  .max(PASSWORD_MAX, 'auth.errors.password')
export const usernameField = z
  .string()
  .trim()
  .min(USERNAME_MIN, 'auth.errors.username')
  .max(USERNAME_MAX, 'auth.errors.username')
export const codeField = z.string().regex(/^\d{6}$/, 'auth.errors.code')
