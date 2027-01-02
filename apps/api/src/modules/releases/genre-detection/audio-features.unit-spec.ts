import { describe, expect, it } from '@jest/globals'
import { audioFeatures, MODEL_FRAMES, MODEL_MELS } from './audio-features'

/** A chirp over a tone with a DC offset, so every preparation step leaves a trace. */
const signal = (length: number) =>
  Float32Array.from(
    { length },
    (_, i) => 0.3 * Math.sin(i * 0.05) + 0.2 * Math.sin(i * i * 1e-5) + 0.05,
  )
const SILENT_PADDING = 0.46703

describe('audioFeatures', () => {
  it('matches the reference ASTFeatureExtractor', () => {
    const features = audioFeatures(signal(20_000))
    expect(features).toHaveLength(MODEL_FRAMES * MODEL_MELS)
    for (const [index, value] of REFERENCE) expect(features[index]).toBeCloseTo(value, 4)
  })

  it('pads audio that ends early, from the first missing frame', () => {
    const features = audioFeatures(signal(400))
    expect(features[MODEL_MELS - 1]).not.toBeCloseTo(SILENT_PADDING, 3)
    expect(features[MODEL_MELS]).toBeCloseTo(SILENT_PADDING, 4)
    expect(features.at(-1)).toBeCloseTo(SILENT_PADDING, 4)
  })

  it('is all padding for audio shorter than one frame', () => {
    expect(new Set(audioFeatures(signal(399))).size).toBe(1)
    expect(new Set(audioFeatures(new Float32Array())).size).toBe(1)
  })

  it('ignores audio beyond the model input', () => {
    const limit = 400 + 160 * (MODEL_FRAMES - 1)
    expect(audioFeatures(signal(limit + 5_000))).toEqual(audioFeatures(signal(limit)))
  })
})

/** `[index, value]` pairs computed by Transformers.js' ASTFeatureExtractor for 20 000 samples. */
const REFERENCE: [number, number][] = [
  [0, 0.10599],
  [5, 0.15317],
  [20, -0.98102],
  [37, -1.27759],
  [64, -1.27759],
  [127, -1.27759],
  [6410, 0.17879],
  [6460, -1.27759],
  [11560, -0.26944],
  [15621, 0.15089],
  [15646, -0.90487],
  [15744, 0.46703],
]
