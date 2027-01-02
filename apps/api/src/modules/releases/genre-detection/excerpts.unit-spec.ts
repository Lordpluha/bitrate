import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { decodeExcerpt, excerptStarts } from './excerpts'

type Callback = (error: Error | null, result?: { stdout: Buffer }) => void
const execFile = jest.fn<(file: string, args: string[], options: object, done: Callback) => void>()
jest.mock('node:child_process', () => ({
  execFile: (...args: Parameters<typeof execFile>) => execFile(...args),
}))

describe('excerptStarts', () => {
  it.each([
    ['a full track', 200, [35, 95, 155]],
    ['a track barely longer than one excerpt', 12, [0, 1, 2]],
    ['a track of exactly one excerpt', 10, [0]],
    ['a jingle', 4, [0]],
    ['an unknown duration', null, [0]],
  ])('spreads the excerpts of %s', (_case, duration, starts) => {
    expect(excerptStarts(duration)).toEqual(starts)
  })

  it('lists overlapping excerpts once', () => {
    expect(excerptStarts(11)).toEqual([0, 1])
  })
})

describe('decodeExcerpt', () => {
  beforeEach(() => {
    execFile.mockReset()
  })

  it('decodes ten seconds to mono 16 kHz float samples', async () => {
    // A leading byte puts the samples at an odd offset; the trailing one is half a sample.
    const samples = Buffer.from(Float32Array.of(0.25, -1).buffer)
    const stdout = Buffer.concat([Buffer.of(7), samples, Buffer.of(7)]).subarray(1)
    execFile.mockImplementation((_file, _args, _options, done) => done(null, { stdout }))
    await expect(decodeExcerpt('/tmp/master', 35)).resolves.toEqual(Float32Array.of(0.25, -1))
    const args = '-v error -ss 35 -t 10 -i /tmp/master -ac 1 -ar 16000 -f f32le pipe:1'.split(' ')
    expect(execFile).toHaveBeenCalledWith(
      'ffmpeg',
      args,
      { encoding: 'buffer', maxBuffer: 1_280_000, timeout: 30_000 },
      expect.any(Function),
    )
  })

  it('reports audio ffmpeg cannot read', async () => {
    execFile.mockImplementation((_file, _args, _options, done) => done(new Error('bad data')))
    await expect(decodeExcerpt('/tmp/master', 0)).rejects.toThrow('bad data')
  })
})
