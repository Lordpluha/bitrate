export const auth = {
  'auth.emailAddress': 'Email Address',
  'auth.password': 'Password',
  'auth.password.show': 'Show password',
  'auth.password.hide': 'Hide password',
  'auth.verifyEmail': 'Verify email',
  'auth.legal.terms': 'Terms of Use',
  'auth.legal.community': 'Community Guidelines',
  'auth.legal.privacy': 'Privacy Policy',
  'auth.legal.artistAgreement': 'Artist Agreement',
  'auth.social.consent':
    'I am at least 16 years old, I accept the {terms}, {community} and {artistAgreement}, and I have read the {privacy}.',
  'auth.social.consentRequired':
    'Accept the Terms of Use, Community Guidelines and Artist Agreement to continue.',
  'auth.social.google': 'Continue with Google',
  'auth.social.facebook': 'Continue with Facebook',
  'auth.validation.emailRequired': 'Email is required',
  'auth.validation.emailInvalid': 'Please enter a valid email address',
  'auth.validation.passwordRequired': 'Password is required',
  'auth.validation.passwordEmpty': 'Please enter a password',
  'auth.validation.passwordTooShort': 'Password must be at least 10 characters',
  'auth.validation.passwordLetter': 'Password must contain at least one letter',
  'auth.validation.passwordNumberOrSymbol':
    'Password must contain a number or special character',
  'auth.validation.acceptLegal':
    'You must accept the Terms of Use and Community Guidelines',
  'auth.validation.acceptArtistAgreement':
    'You must accept the Artist Agreement',
  'auth.login.title': 'Welcome back!',
  'auth.login.submitting': 'Logging in...',
  'auth.login.noAccount': "Don't have an account?",
  'auth.login.signUp': 'Sign up.',
  'auth.login.verifyFirst': 'Verify your email before signing in.',
  'auth.login.invalidCredentials':
    'Invalid email or password. Please try again.',
  'auth.oauth.failed': 'Social sign-in did not finish. Please try again.',
  'auth.oauth.failed.accountExists':
    'An account with this email already exists. Sign in with your password and confirm your email first.',
  'auth.oauth.failed.accountUnavailable':
    'This account is no longer available.',
  'auth.oauth.failed.cancelled':
    'Sign-in was cancelled. Choose a way to sign in to continue.',
  'auth.oauth.failed.emailMissing':
    'We did not receive an email address from that account. Allow access to your email, or sign in another way.',
  'auth.oauth.failed.emailUnverified':
    'That account has not confirmed its email address. Confirm it with the provider, or sign in another way.',
  'auth.oauth.failed.expired':
    'Your sign-in session expired. Please try again.',
  'auth.oauth.failed.legal':
    'To create an account, accept the Terms of Use, Community Guidelines and Artist Agreement first.',
  'auth.oauth.failed.unavailable':
    'This sign-in option is not available yet. Use another way to sign in.',
  'auth.twoFactor.title': 'Verify your sign-in',
  'auth.twoFactor.description': 'Enter the code from your authenticator app.',
  'auth.twoFactor.codeLabel': 'Authentication code',
  'auth.twoFactor.codeFormat': 'Enter the 6-digit code from your authenticator',
  'auth.twoFactor.submit': 'Verify and sign in',
  'auth.twoFactor.back': 'Back to sign-in',
  'auth.twoFactor.expired':
    'Your sign-in attempt expired. Go back and sign in again.',
  'auth.twoFactor.invalidCode': 'Invalid or expired code. Please try again.',
  'auth.twoFactor.failed': 'Could not verify your code. Please try again.',
  'auth.registration.title': 'Sign up and immerse yourself in music',
  'auth.registration.haveAccount': 'Already have an account?',
  'auth.registration.logIn': 'Log in.',
  'auth.registration.back': 'Back to email step',
  'auth.registration.step': 'Step 2 of 2',
  'auth.registration.createPassword': 'Create a password',
  'auth.registration.submitting': 'Creating account...',
  'auth.registration.legalConsent':
    'I am at least 16 years old, I accept the {terms} and {community}, and I have read the {privacy}.',
  'auth.registration.artistAgreementConsent': 'I accept the {artistAgreement}.',
  'auth.registration.created':
    'Account created. Verify your email before signing in.',
  'auth.registration.emailTaken':
    'This email is already registered. Please log in instead.',
  'auth.registration.emailCheckFailed': 'Unable to verify this email right now',
  'auth.registration.failed': 'Registration failed',
  'auth.registration.rulesTitle': 'Password must contain at least:',
  'auth.registration.ruleLetter': '1 letter',
  'auth.registration.ruleNumberOrSymbol':
    '1 number or special symbol (for example, # ? ! &)',
  'auth.registration.ruleLength': '10 characters',
  'auth.forgot.title': 'Forgot password',
  'auth.forgot.email': 'Email',
  'auth.forgot.submit': 'Send reset link',
  'auth.forgot.sent': 'If that email exists, a reset link was sent',
  'auth.forgot.failed': 'Unable to process request',
  'auth.reset.title': 'Reset password',
  'auth.reset.newPassword': 'New password',
  'auth.reset.confirm': 'Confirm password',
  'auth.reset.submit': 'Set new password',
  'auth.reset.passwordTooShort': 'Password must be at least 6 characters',
  'auth.reset.mismatch': 'Passwords do not match',
  'auth.reset.missingToken': 'Missing token',
  'auth.reset.done': 'Password updated — please log in',
  'auth.reset.failed': 'Unable to reset password',
  'auth.verify.title': 'Verify your email',
  'auth.verify.ready': 'You’re ready to make some noise.',
  'auth.verify.oneMoreStep': 'One more step to your artist workspace.',
  'auth.verify.verified': 'Your email has been verified. You can now sign in.',
  'auth.verify.instructions':
    'Enter the six-digit code from your verification email. The code is valid for 10 minutes.',
  'auth.verify.emailLabel': 'Email address',
  'auth.verify.codeLabel': 'Verification code',
  'auth.verify.codeHint': 'Six digits. You can paste the entire code.',
  'auth.verify.codeFormat': 'Enter the six-digit code',
  'auth.verify.submit': 'Verify and continue',
  'auth.verify.resend': 'Resend verification email',
  'auth.verify.resendIn': 'Send again in {seconds}s',
  'auth.verify.development':
    'Local email delivery is disabled. Use the verification code in the API terminal.',
  'auth.verify.unavailable':
    'The verification email could not be sent. Please try again later or contact support.',
  'auth.verify.requested':
    'If the account needs verification, a new code has been requested. Check your inbox and spam folder.',
  'auth.verify.backToLogin': 'Back to login',
  'auth.verify.verifyFailed':
    'Unable to verify your email right now. Please try again.',
  'auth.verify.resendFailed':
    'Could not resend the verification email. Please try again.',
  'auth.verify.rateLimited': 'Please wait one minute before trying again.',
  'auth.verify.codeInvalid':
    'This code is invalid or expired. Request a new code if needed.',
  'auth.verify.linkInvalid': 'This verification link is invalid or expired.',
} as const
