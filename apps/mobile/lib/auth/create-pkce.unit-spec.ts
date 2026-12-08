import * as Crypto from 'expo-crypto'

import { createPkce } from './create-pkce'

/** RFC 7636 appendix B: the random octets, and the verifier and challenge they must produce. */
const RFC_OCTETS = [
  116, 24, 223, 180, 151, 153, 224, 37, 79, 250, 96, 125, 216, 173, 187, 186, 22, 212, 37, 77, 105, 214, 191, 240,
  91, 88, 5, 88, 83, 132, 141, 121,
]
const RFC_VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'
const RFC_CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'

jest.mock('expo-crypto', () => {
  const nodeCrypto = jest.requireActual<typeof import('node:crypto')>('node:crypto')
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    CryptoEncoding: { BASE64: 'base64', HEX: 'hex' },
    getRandomBytes: jest.fn((size: number) => new Uint8Array(nodeCrypto.randomBytes(size))),
    // Like the native module: hex unless base64 is asked for.
    digestStringAsync: (_algorithm: string, data: string, options?: { encoding?: string }) =>
      Promise.resolve(
        nodeCrypto
          .createHash('sha256')
          .update(data)
          .digest(options?.encoding === 'base64' ? 'base64' : 'hex'),
      ),
  }
})

describe('createPkce', () => {
  it('turns the RFC 7636 octets into its verifier and S256 challenge', async () => {
    jest.mocked(Crypto.getRandomBytes).mockReturnValueOnce(new Uint8Array(RFC_OCTETS))

    await expect(createPkce()).resolves.toEqual({ verifier: RFC_VERIFIER, challenge: RFC_CHALLENGE })
    expect(Crypto.getRandomBytes).toHaveBeenCalledWith(32)
  })

  it('makes a fresh 43-character verifier every time', async () => {
    const [a, b] = await Promise.all([createPkce(), createPkce()])

    expect(a.verifier).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(a.challenge).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(a.verifier).not.toBe(b.verifier)
  })
})
