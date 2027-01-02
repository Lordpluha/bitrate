/** Samples in one FFT; a 25 ms frame (400 samples at 16 kHz) is zero-padded to it. */
export const FFT_SIZE = 512

/** Bit-reversed index of every FFT input position. */
const REVERSED = Uint16Array.from({ length: FFT_SIZE }, (_, index) => {
  let reversed = 0
  for (let bit = 1; bit < FFT_SIZE; bit <<= 1) reversed = (reversed << 1) | (index & bit ? 1 : 0)
  return reversed
})

/** Squared magnitude of bins 0 to `FFT_SIZE / 2` of a real frame, by radix-2 FFT. */
export function powerSpectrum(frame: Float64Array): Float64Array {
  const re = Float64Array.from(REVERSED, (source) => frame[source] ?? 0)
  const im = new Float64Array(FFT_SIZE)
  for (let size = 2; size <= FFT_SIZE; size *= 2) {
    const half = size / 2
    for (let k = 0; k < half; k += 1) {
      const angle = (-2 * Math.PI * k) / size
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      for (let even = k; even < FFT_SIZE; even += size) {
        const odd = even + half
        const oddRe = (re[odd] ?? 0) * cos - (im[odd] ?? 0) * sin
        const oddIm = (re[odd] ?? 0) * sin + (im[odd] ?? 0) * cos
        const evenRe = re[even] ?? 0
        const evenIm = im[even] ?? 0
        re[odd] = evenRe - oddRe
        im[odd] = evenIm - oddIm
        re[even] = evenRe + oddRe
        im[even] = evenIm + oddIm
      }
    }
  }
  return Float64Array.from(
    { length: FFT_SIZE / 2 + 1 },
    (_, bin) => (re[bin] ?? 0) ** 2 + (im[bin] ?? 0) ** 2,
  )
}
