import { melFilters } from './mel-filters'
import { FFT_SIZE, powerSpectrum } from './power-spectrum'

/** Samples per second the model was trained on. */
export const MODEL_SAMPLE_RATE = 16_000
/** Time frames in one model input; shorter audio is padded. */
export const MODEL_FRAMES = 1024
/** Mel bands per frame. */
export const MODEL_MELS = 128

const FRAME_SAMPLES = 400
const HOP_SAMPLES = 160
const PREEMPHASIS = 0.97
/** Kaldi's energy floor (float epsilon), which keeps the logarithm finite. */
const ENERGY_FLOOR = 1.192092955078125e-7
/** AudioSet statistics from the model's preprocessor_config.json. */
const MEAN = -4.2677393
const STD = 4.5689974

const WINDOW = Float64Array.from(
  { length: FRAME_SAMPLES },
  (_, index) => 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / (FRAME_SAMPLES - 1)),
)
const FILTERS = melFilters(MODEL_MELS, MODEL_SAMPLE_RATE)

/** One frame without its DC offset, pre-emphasised and windowed, as Kaldi prepares it. */
function prepareFrame(samples: Float32Array, start: number): Float64Array {
  const raw = samples.subarray(start, start + FRAME_SAMPLES)
  const offset = raw.reduce((sum, sample) => sum + sample, 0) / FRAME_SAMPLES
  const frame = new Float64Array(FFT_SIZE)
  for (let index = 0; index < FRAME_SAMPLES; index += 1) {
    const current = (raw[index] ?? 0) - offset
    const previous = (raw[Math.max(0, index - 1)] ?? 0) - offset
    frame[index] = (current - PREEMPHASIS * previous) * (WINDOW[index] ?? 0)
  }
  return frame
}

/**
 * The normalised log-mel spectrogram the Audio Spectrogram Transformer expects, as
 * `MODEL_FRAMES` rows of `MODEL_MELS`. Mirrors `ASTFeatureExtractor`; a change here silently
 * degrades the model, so the unit spec pins reference values from that extractor.
 */
export function audioFeatures(samples: Float32Array): Float32Array {
  const features = new Float32Array(MODEL_FRAMES * MODEL_MELS).fill(-MEAN / (STD * 2))
  const available = Math.floor((samples.length - FRAME_SAMPLES) / HOP_SAMPLES) + 1
  const frames = Math.min(MODEL_FRAMES, Math.max(0, available))
  for (let frame = 0; frame < frames; frame += 1) {
    const power = powerSpectrum(prepareFrame(samples, frame * HOP_SAMPLES))
    FILTERS.forEach((filter, band) => {
      const energy = filter.reduce((sum, weight, bin) => sum + weight * (power[bin] ?? 0), 0)
      const log = Math.log(Math.max(ENERGY_FLOOR, energy))
      features[frame * MODEL_MELS + band] = (log - MEAN) / (STD * 2)
    })
  }
  return features
}
