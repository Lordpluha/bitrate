import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { z } from 'zod'
import { excerptStarts } from './excerpts'

const execFileAsync = promisify(execFile)

/** Three excerpts take about 15 s on one CPU; far beyond that the process is stuck. */
const CLASSIFY_TIMEOUT_MS = 180_000

const genresSchema = z.array(z.string())

/** Runs the genre model on an audio file in a child process (see `classify.process.ts`). */
export async function classifyGenres(
  modelPath: string,
  audioPath: string,
  duration: number | null,
): Promise<string[]> {
  const { stdout } = await execFileAsync(
    process.execPath,
    [
      join(__dirname, 'classify.process.js'),
      modelPath,
      audioPath,
      ...excerptStarts(duration).map(String),
    ],
    // The child needs PATH for ffmpeg and none of the worker's secrets.
    { timeout: CLASSIFY_TIMEOUT_MS, killSignal: 'SIGKILL', env: { PATH: process.env.PATH } },
  )
  return genresSchema.parse(JSON.parse(stdout))
}
