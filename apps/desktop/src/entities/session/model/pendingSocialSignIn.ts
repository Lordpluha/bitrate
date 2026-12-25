/** Where the verifier waits while the user is in the browser; cleared the moment it is read. */
const STORAGE_KEY = 'bitrate.socialSignIn.verifier'

/**
 * Keeps the PKCE verifier of the sign-in now running in the system browser. Session storage, so
 * it survives a renderer reload but not the app; a second start replaces the first, and taking it
 * removes it, so one verifier serves one code.
 */
export const rememberSignInVerifier = (verifier: string): void => {
  try {
    sessionStorage.setItem(STORAGE_KEY, verifier)
  } catch {
    // Storage blocked: the callback then reports an expired sign-in and the user starts again.
  }
}

/** The waiting verifier, removed as it is read; `null` when no sign-in is waiting. */
export const takeSignInVerifier = (): string | null => {
  try {
    const verifier = sessionStorage.getItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_KEY)
    return verifier
  } catch {
    return null
  }
}
