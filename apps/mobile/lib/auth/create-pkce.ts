import * as Crypto from 'expo-crypto'

/** 32 random bytes make a 43-character verifier, the RFC 7636 minimum. */
const VERIFIER_BYTES = 32

/** A PKCE pair: the verifier stays in memory, only the challenge leaves the app. */
export type Pkce = { verifier: string; challenge: string }

const toBase64Url = (base64: string) =>
  base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/**
 * A fresh PKCE verifier and its S256 challenge for one social sign-in. Whoever intercepts the
 * `bitrate://` redirect gets only the code; without this verifier the API will not redeem it.
 */
export async function createPkce(): Promise<Pkce> {
  const bytes = Crypto.getRandomBytes(VERIFIER_BYTES)
  const verifier = toBase64Url(btoa(String.fromCharCode(...bytes)))
  const digest = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
    encoding: Crypto.CryptoEncoding.BASE64,
  })
  return { verifier, challenge: toBase64Url(digest) }
}
