import { createHash } from 'node:crypto'

import { createPkce } from './create-pkce'

jest.mock('expo-crypto', () => {
  const nodeCrypto = jest.requireActual<typeof import('node:crypto')>('node:crypto')
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    CryptoEncoding: { BASE64: 'base64' },
    getRandomBytes: (size: number) => new Uint8Array(nodeCrypto.randomBytes(size)),
    digestStringAsync: (_algorithm: string, data: string) =>
      Promise.resolve(nodeCrypto.createHash('sha256').update(data).digest('base64')),
  }
})

describe('createPkce', () => {
  it('makes an RFC 7636 verifier and its unpadded base64url S256 challenge', async () => {
    const { verifier, challenge } = await createPkce()

    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(challenge).toBe(createHash('sha256').update(verifier).digest('base64url'))
  })

  it('never repeats a verifier', async () => {
    const [a, b] = await Promise.all([createPkce(), createPkce()])

    expect(a.verifier).not.toBe(b.verifier)
  })
})
