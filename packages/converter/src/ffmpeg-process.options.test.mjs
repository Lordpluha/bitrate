import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const execaMock = vi.hoisted(() => vi.fn())
vi.mock('execa', () => ({ execa: execaMock }))

import { FfmpegError, runFfmpeg, TailByteBuffer } from './ffmpeg-process.mjs'

beforeEach(() => {
  execaMock.mockReset()
  execaMock.mockResolvedValue({})
})

afterEach(() => {
  vi.useRealTimers()
})

/** Makes the mocked run take `ms` of fake wall-clock time, then settle as `outcome` says. */
const runTaking = (ms, outcome) => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(1_000)
  execaMock.mockImplementation(async () => {
    vi.setSystemTime(1_000 + ms)
    return outcome()
  })
}

describe('TailByteBuffer under its limit', () => {
  it('keeps every byte when more than half the limit was written', () => {
    const tail = new TailByteBuffer(8)
    tail.push(Buffer.from('abcdef'))
    expect(tail.toString()).toBe('abcdef')
  })
})

describe('FfmpegError defaults', () => {
  it('fills missing details with neutral values and sets no cause', () => {
    const error = new FfmpegError('ffmpeg failed', {})

    expect(error).toMatchObject({
      exitCode: null,
      signal: null,
      timedOut: false,
      stderrTail: '',
      args: [],
      durationMs: 0,
    })
    expect('cause' in error).toBe(false)
  })

  it('keeps the details it is given', () => {
    const cause = new Error('spawn failed')
    const error = new FfmpegError('ffmpeg failed', {
      args: ['-i', 'in.wav'],
      durationMs: 42,
      cause,
    })

    expect(error.args).toEqual(['-i', 'in.wav'])
    expect(error.durationMs).toBe(42)
    expect(error.cause).toBe(cause)
  })
})

describe('runFfmpeg options', () => {
  it.each([[''], [null]])('rejects an empty binary path %j before spawning', async (ffmpegPath) => {
    await expect(runFfmpeg([], { ffmpegPath })).rejects.toThrow('FFmpeg binary not found')
    expect(execaMock).not.toHaveBeenCalled()
  })

  it('sets no timeout or forced kill when no timeout is asked for', async () => {
    await runFfmpeg(['-version'], { ffmpegPath: '/fake/ffmpeg' })

    const [, , options] = execaMock.mock.calls[0]
    expect(options).not.toHaveProperty('timeout')
    expect(options).not.toHaveProperty('forceKillAfterDelay')
  })
})

describe('runFfmpeg duration', () => {
  it('reports the elapsed time of a successful run', async () => {
    runTaking(250, () => ({}))

    const result = await runFfmpeg([], { ffmpegPath: '/fake/ffmpeg' })

    expect(result.durationMs).toBe(250)
  })

  it('reports the elapsed time of a failed run', async () => {
    runTaking(400, () => {
      throw Object.assign(new Error('boom'), { exitCode: 1 })
    })

    await expect(runFfmpeg([], { ffmpegPath: '/fake/ffmpeg' })).rejects.toMatchObject({
      durationMs: 400,
    })
  })
})

describe('runFfmpeg failure without an exit code', () => {
  it('reports a generic failure when the process never started', async () => {
    execaMock.mockRejectedValue(Object.assign(new Error('spawn ENOENT'), { code: 'ENOENT' }))

    await expect(runFfmpeg(['-i', 'x'], { ffmpegPath: '/fake/ffmpeg' })).rejects.toMatchObject({
      name: 'FfmpegError',
      message: 'ffmpeg failed',
      exitCode: null,
      args: ['-i', 'x'],
    })
  })
})
