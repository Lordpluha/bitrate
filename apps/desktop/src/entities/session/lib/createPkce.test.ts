import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPkce } from './createPkce'

/** RFC 7636 appendix B: the random octets, and the verifier and challenge they must produce. */
const RFC_OCTETS = [
  116, 24, 223, 180, 151, 153, 224, 37, 79, 250, 96, 125, 216, 173, 187, 186, 22, 212, 37, 77, 105,
  214, 191, 240, 91, 88, 5, 88, 83, 132, 141, 121,
]
const RFC_VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'
const RFC_CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'

describe('createPkce', () => {
  afterEach(() => vi.restoreAllMocks())

  it('turns the RFC 7636 octets into its verifier and S256 challenge', async () => {
    vi.spyOn(crypto, 'getRandomValues').mockImplementation(
      (array: ArrayBufferView<ArrayBuffer>) => {
        if (array instanceof Uint8Array) array.set(RFC_OCTETS)
        return array
      },
    )

    await expect(createPkce()).resolves.toEqual({
      verifier: RFC_VERIFIER,
      challenge: RFC_CHALLENGE,
    })
  })

  it('never repeats a verifier', async () => {
    const [a, b] = await Promise.all([createPkce(), createPkce()])

    expect(a.verifier).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(a.verifier).not.toBe(b.verifier)
  })
})
