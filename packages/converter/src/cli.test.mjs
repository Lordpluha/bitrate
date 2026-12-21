import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// ── Hoisted mocks ──────────────────────────────────────────────────────────
const converters = vi.hoisted(() => ({
  convertVideo: vi.fn(),
  convertImage: vi.fn(),
}))

vi.mock('./video.mjs', () => ({ convertVideo: converters.convertVideo }))
vi.mock('./image.mjs', () => ({ convertImage: converters.convertImage }))

// ── Harness ────────────────────────────────────────────────────────────────
/** Thrown by the first `process.exit` so the CLI stops where a real exit would. */
class ExitSignal extends Error {}

const originalArgv = process.argv
let exit
let log
let error

/** Runs the CLI module (it calls `main()` on import) with the given arguments. */
async function runCli(args) {
  process.argv = ['node', 'media-converter', ...args]
  vi.resetModules()
  await import('./cli.mjs')
  await new Promise((resolve) => setImmediate(resolve))
}

const firstExitCode = () => exit.mock.calls[0]?.[0]
const printedHelp = () => log.mock.calls.some(([text]) => String(text).includes('USAGE:'))

beforeEach(() => {
  converters.convertVideo.mockReset().mockResolvedValue({})
  converters.convertImage.mockReset().mockResolvedValue({})
  exit = vi.spyOn(process, 'exit').mockImplementationOnce(() => {
    throw new ExitSignal()
  })
  exit.mockImplementation(() => undefined)
  log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
  error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(() => {
  process.argv = originalArgv
  vi.restoreAllMocks()
})

// ── Tests ──────────────────────────────────────────────────────────────────
describe('media-converter CLI', () => {
  describe('help', () => {
    it.each([
      ['no arguments', []],
      ['the help command', ['help']],
      ['--help as the only argument', ['--help']],
      ['-h as the only argument', ['-h']],
      ['--help after a command', ['video', '-i', 'movie.mp4', '--help']],
      ['-h grouped with another flag', ['video', '-hi', 'movie.mp4']],
    ])('prints help and exits 0 for %s', async (_name, args) => {
      await runCli(args)

      expect(printedHelp()).toBe(true)
      expect(firstExitCode()).toBe(0)
      expect(converters.convertVideo).not.toHaveBeenCalled()
      expect(converters.convertImage).not.toHaveBeenCalled()
    })
  })

  describe('input validation', () => {
    it('fails with help when the command has no --input', async () => {
      await runCli(['video', '-o', 'out.m4a'])

      expect(error).toHaveBeenCalledWith('❌ Error: --input is required\n')
      expect(printedHelp()).toBe(true)
      expect(firstExitCode()).toBe(1)
      expect(converters.convertVideo).not.toHaveBeenCalled()
    })

    it('does not read options from the command position', async () => {
      await runCli(['-i', 'movie.mp4'])

      expect(error).toHaveBeenCalledWith('❌ Error: --input is required\n')
      expect(firstExitCode()).toBe(1)
    })

    it('rejects an unknown command after printing help', async () => {
      await runCli(['audio', '-i', 'song.wav'])

      expect(error).toHaveBeenCalledWith('❌ Unknown command: audio\n')
      expect(printedHelp()).toBe(true)
      expect(firstExitCode()).toBe(1)
      expect(converters.convertVideo).not.toHaveBeenCalled()
      expect(converters.convertImage).not.toHaveBeenCalled()
    })
  })

  describe('video command', () => {
    it('passes defaults for omitted options', async () => {
      await runCli(['video', '-i', 'movie.mp4'])

      expect(converters.convertVideo).toHaveBeenCalledWith({
        input: 'movie.mp4',
        output: undefined,
        bitrate: '128k',
        quality: 1,
        profile: 'aac_low',
      })
      expect(converters.convertImage).not.toHaveBeenCalled()
      expect(exit).not.toHaveBeenCalled()
      expect(log).not.toHaveBeenCalled()
    })

    it('passes every option given with short flags', async () => {
      await runCli(['video', '-i', 'movie.mp4', '-o', 'audio.m4a', '-b', '192k', '-q', '1.5'])

      expect(converters.convertVideo).toHaveBeenCalledWith({
        input: 'movie.mp4',
        output: 'audio.m4a',
        bitrate: '192k',
        quality: 1.5,
        profile: 'aac_low',
      })
    })

    it('passes long-form options and ignores unknown flags', async () => {
      await runCli(['video', '--input', 'movie.mp4', '--profile', 'aac_he', '--verbose'])

      expect(converters.convertVideo).toHaveBeenCalledWith(
        expect.objectContaining({ input: 'movie.mp4', profile: 'aac_he' }),
      )
      expect(exit).not.toHaveBeenCalled()
    })

    it('reports a failed conversion and exits 1', async () => {
      converters.convertVideo.mockRejectedValueOnce(new Error('ffmpeg crashed'))

      await runCli(['video', '-i', 'movie.mp4'])

      expect(error).toHaveBeenCalledWith('❌ Conversion failed: ffmpeg crashed')
      expect(firstExitCode()).toBe(1)
    })
  })

  describe('image command', () => {
    it('passes defaults for omitted options', async () => {
      await runCli(['image', '-i', 'cover.png'])

      expect(converters.convertImage).toHaveBeenCalledWith({
        input: 'cover.png',
        output: undefined,
        quality: 80,
        lossless: false,
      })
      expect(converters.convertVideo).not.toHaveBeenCalled()
      expect(exit).not.toHaveBeenCalled()
    })

    it('passes the output, an integer quality and lossless mode', async () => {
      await runCli(['image', '-i', 'cover.png', '-o', 'cover.webp', '-q', '85.7', '--lossless'])

      expect(converters.convertImage).toHaveBeenCalledWith({
        input: 'cover.png',
        output: 'cover.webp',
        quality: 85,
        lossless: true,
      })
    })
  })

  describe('unexpected failures', () => {
    it('reports an error thrown outside conversion and exits 1', async () => {
      exit.mockReset().mockImplementation(() => undefined)
      const failure = new Error('stdout closed')
      log.mockImplementation(() => {
        throw failure
      })

      await runCli([])

      expect(error).toHaveBeenCalledWith('Unhandled error:', failure)
      expect(exit).toHaveBeenCalledWith(1)
    })
  })
})
