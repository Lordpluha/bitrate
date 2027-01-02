import { FFT_SIZE } from './power-spectrum'

/** Lowest frequency the filters cover, in Hz. */
const LOW_HZ = 20

/** Kaldi's mel scale. */
const mel = (hz: number) => 1127 * Math.log(1 + hz / 700)

/**
 * Kaldi triangular mel filters: for each of `count` bands, a weight per FFT bin. The bands are
 * evenly spaced on the mel scale between 20 Hz and half of `sampleRate`.
 */
export function melFilters(count: number, sampleRate: number): Float64Array[] {
  const low = mel(LOW_HZ)
  const step = (mel(sampleRate / 2) - low) / (count + 1)
  return Array.from({ length: count }, (_, band) => {
    const left = low + band * step
    return Float64Array.from({ length: FFT_SIZE / 2 + 1 }, (_weight, bin) => {
      const position = (mel((bin * sampleRate) / FFT_SIZE) - left) / step
      return Math.max(0, Math.min(position, 2 - position))
    })
  })
}
