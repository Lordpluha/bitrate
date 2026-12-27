import { createRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { ForgotPasswordScreen } from '@/screens/auth/ForgotPasswordScreen'
import { LoginScreen } from '@/screens/auth/LoginScreen'
import { OAuthCallbackScreen } from '@/screens/auth/OAuthCallbackScreen'
import { RegistrationScreen } from '@/screens/auth/RegistrationScreen'
import { ResetPasswordScreen } from '@/screens/auth/ResetPasswordScreen'
import { TwoFactorScreen } from '@/screens/auth/TwoFactorScreen'
import { VerifyEmailScreen } from '@/screens/auth/VerifyEmailScreen'
import { RouteError } from './RouteError'
import { rootRoute } from './rootRoute'

/** A full-window screen outside the shell: signing in, signing up and recovery. */
const screen = (path: string, component: () => ReactNode) =>
  createRoute({ getParentRoute: () => rootRoute, path, component, errorComponent: RouteError })

export const authScreens = [
  screen('/auth/login', LoginScreen),
  screen('/auth/login/2fa', TwoFactorScreen),
  screen('/auth/registration', RegistrationScreen),
  screen('/auth/forgot-password', ForgotPasswordScreen),
  screen('/auth/reset-password', ResetPasswordScreen),
  screen('/auth/verify-email', VerifyEmailScreen),
  screen('/auth/oauth-callback', OAuthCallbackScreen),
]
