import { describe, expect, it } from '@jest/globals'
import { classifyProcessingError } from './classify'

/** The FFmpeg-specific fields `@bitrate/converter`'s `FfmpegError` carries. */
type FfmpegFields = {
  exitCode: number | null
  signal: string | null
  timedOut: boolean
  stderrTail: string
  args: string[]
}

/** Builds an error with FFmpeg fields under the given constructor name. */
function errorNamed(name: string, fields: FfmpegFields): Error {
  const error = new Error('ffmpeg failed')
  error.name = name
  return Object.assign(error, fields)
}

const timedOut: FfmpegFields = {
  exitCode: null,
  signal: null,
  timedOut: true,
  stderrTail: '',
  args: [],
}
const signalled: FfmpegFields = { ...timedOut, timedOut: false, signal: 'SIGKILL' }
const exited: FfmpegFields = { ...timedOut, timedOut: false, exitCode: 1 }

describe('classifyProcessingError — FFmpeg detail', () => {
  it.each([
    ['TIMEOUT', false, timedOut],
    ['FFMPEG_SIGNAL', true, signalled],
    ['FFMPEG_EXIT', false, exited],
  ] as const)(
    'reports %s with no stderr or command when FFmpeg gave none',
    (code, retryable, fields) => {
      expect(classifyProcessingError(errorNamed('FfmpegError', fields))).toEqual({
        code,
        retryable,
        exitCode: fields.exitCode,
        signal: fields.signal,
        stderrTail: null,
        commandSummary: null,
      })
    },
  )

  it.each([
    ['TIMEOUT', timedOut],
    ['FFMPEG_SIGNAL', signalled],
    ['FFMPEG_EXIT', exited],
  ] as const)('reports %s with the stderr tail and the joined command', (code, fields) => {
    const error = errorNamed('FfmpegError', {
      ...fields,
      stderrTail: 'Invalid data found',
      args: ['-i', 'in.wav', 'out.opus'],
    })

    expect(classifyProcessingError(error)).toMatchObject({
      code,
      stderrTail: 'Invalid data found',
      commandSummary: '-i in.wav out.opus',
    })
  })

  it('reports a single-argument command rather than dropping it', () => {
    const error = errorNamed('FfmpegError', { ...exited, args: ['-version'] })

    expect(classifyProcessingError(error).commandSummary).toBe('-version')
  })

  it('does not treat an error with FFmpeg-like fields but another name as FFmpeg', () => {
    const error = errorNamed('TypeError', { ...exited, stderrTail: 'tail', args: ['-i'] })

    expect(classifyProcessingError(error)).toEqual({
      code: 'UNKNOWN',
      retryable: true,
      exitCode: null,
      signal: null,
      stderrTail: null,
      commandSummary: null,
    })
  })
})

describe('classifyProcessingError — storage error names', () => {
  it('does not treat a name that merely contains S3 as a storage error', () => {
    const error = new Error('upload failed')
    error.name = 'NotS3Error'

    expect(classifyProcessingError(error).code).toBe('UNKNOWN')
  })
})
