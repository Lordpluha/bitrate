import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { MODEL_SAMPLE_RATE } from './audio-features'

const execFileAsync = promisify(execFile)

/** The model listens to this many seconds at a time. */
const EXCERPT_SECONDS = 10

/** Centres of the excerpts as shares of the track, away from the intro and the outro. */
const CENTRES = [0.2, 0.5, 0.8]

/** Decoding ten seconds is quick; a stuck ffmpeg must not hold the worker. */
const DECODE_TIMEOUT_MS = 30_000

/** Start seconds of the excerpts; one from the beginning when the track is short or unknown. */
export function excerptStarts(duration: number | null): number[] {
  if (duration === null || duration <= EXCERPT_SECONDS) return [0]
  const last = duration - EXCERPT_SECONDS
  const starts = CENTRES.map((centre) => duration * centre - EXCERPT_SECONDS / 2)
  return [...new Set(starts.map((start) => Math.round(Math.min(last, Math.max(0, start)))))]
}

/** Decodes one excerpt to mono samples at the model's rate. */
export async function decodeExcerpt(path: string, start: number): Promise<Float32Array> {
  const input = ['-v', 'error', '-ss', String(start), '-t', String(EXCERPT_SECONDS), '-i', path]
  const output = ['-ac', '1', '-ar', String(MODEL_SAMPLE_RATE), '-f', 'f32le', 'pipe:1']
  const { stdout } = await execFileAsync('ffmpeg', [...input, ...output], {
    encoding: 'buffer',
    maxBuffer: 2 * EXCERPT_SECONDS * MODEL_SAMPLE_RATE * Float32Array.BYTES_PER_ELEMENT,
    timeout: DECODE_TIMEOUT_MS,
  })
  // Copy into an aligned buffer: a Node Buffer may start at an odd byte offset.
  const bytes = new Uint8Array(stdout)
  return new Float32Array(bytes.buffer, 0, Math.floor(bytes.length / 4))
}
