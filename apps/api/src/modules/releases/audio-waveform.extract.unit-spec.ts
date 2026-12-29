import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { extractWaveform } from './audio-waveform'

type ExecFileCallback = (error: Error | null, result?: { stdout: Buffer; stderr: Buffer }) => void
type ExecFileMock = (
  file: string,
  args: string[],
  options: Record<string, unknown>,
  callback: ExecFileCallback,
) => void

const execFileMock = jest.fn<ExecFileMock>()

jest.mock('node:child_process', () => ({
  execFile: (...args: Parameters<ExecFileMock>) => execFileMock(...args),
}))

function pcm(samples: number[]): Buffer {
  return Buffer.from(Int16Array.from(samples).buffer)
}

describe('extractWaveform', () => {
  afterEach(() => {
    execFileMock.mockReset()
  })

  it('decodes the file with ffmpeg to bounded 8 kHz mono PCM', async () => {
    execFileMock.mockImplementation((_file, _args, _options, callback) => {
      callback(null, { stdout: pcm([10, -20]), stderr: Buffer.alloc(0) })
    })

    await extractWaveform('/tmp/master.wav')

    expect(execFileMock).toHaveBeenCalledWith(
      'ffmpeg',
      ['-v', 'error', '-i', '/tmp/master.wav', '-ac', '1', '-ar', '8000', '-f', 's16le', 'pipe:1'],
      { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024, timeout: 60_000 },
      expect.any(Function),
    )
  })

  it('turns the decoded samples into a scaled waveform', async () => {
    execFileMock.mockImplementation((_file, _args, _options, callback) => {
      callback(null, { stdout: pcm([10, -20, 0, 40]), stderr: Buffer.alloc(0) })
    })

    await expect(extractWaveform('/tmp/master.wav')).resolves.toEqual([0.25, 0.5, 0, 1])
  })

  it('leaves the waveform empty when ffmpeg fails', async () => {
    execFileMock.mockImplementation((_file, _args, _options, callback) => {
      callback(new Error('Invalid data found when processing input'))
    })

    await expect(extractWaveform('/tmp/broken.wav')).resolves.toEqual([])
  })
})
