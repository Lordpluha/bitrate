/** 32 random bytes make a 43-character verifier, the RFC 7636 minimum. */
const VERIFIER_BYTES = 32

/** A PKCE pair: the verifier stays in the renderer, only the challenge leaves it. */
export type Pkce = { verifier: string; challenge: string }

const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

/**
 * A fresh PKCE verifier and its S256 challenge for one social sign-in. Whoever catches the
 * `bitrate://` link gets only the code; without this verifier the API will not redeem it.
 */
export const createPkce = async (): Promise<Pkce> => {
  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(VERIFIER_BYTES)))
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return { verifier, challenge: base64Url(new Uint8Array(digest)) }
}
