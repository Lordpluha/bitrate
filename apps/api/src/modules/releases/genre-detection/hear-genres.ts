import { readFile } from 'node:fs/promises'
import { env, InferenceSession, Tensor } from 'onnxruntime-web/wasm'
import { audioFeatures, MODEL_FRAMES, MODEL_MELS } from './audio-features'
import { decodeExcerpt } from './excerpts'
import { pickGenres } from './pick-genres'

/**
 * Runs the genre model over the excerpts of an audio file that begin at `starts` (seconds).
 * Blocks the thread for about four seconds per excerpt.
 */
export async function hearGenres(
  modelPath: string,
  audioPath: string,
  starts: readonly number[],
): Promise<string[]> {
  // One thread: the worker shares its CPUs with ffmpeg conversions.
  env.wasm.numThreads = 1
  const session = await InferenceSession.create(await readFile(modelPath))
  const [input] = session.inputNames
  const [output] = session.outputNames
  if (!(input && output)) throw new Error('The genre model has no input or output')
  const windows: Float32Array[] = []
  for (const start of starts) {
    const features = audioFeatures(await decodeExcerpt(audioPath, start))
    const tensor = new Tensor('float32', features, [1, MODEL_FRAMES, MODEL_MELS])
    const result = await session.run({ [input]: tensor })
    windows.push(result[output]?.data as Float32Array)
  }
  return pickGenres(windows)
}
