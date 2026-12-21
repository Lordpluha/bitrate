import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const fsMocks = vi.hoisted(() => ({ access: vi.fn(), stat: vi.fn() }))
const execaMock = vi.hoisted(() => vi.fn())

vi.mock('node:fs/promises', () => ({ default: fsMocks }))
vi.mock('execa', () => ({ execa: execaMock }))
vi.mock('ffmpeg-static', () => ({ default: '/fake/ffmpeg' }))

import { convertVideo } from './video.mjs'

/** @type {import('vitest').MockInstance<typeof console.warn>} */
let warnSpy
/** @type {import('vitest').MockInstance<typeof console.log>} */
let logSpy

beforeEach(() => {
  fsMocks.access.mockResolvedValue(undefined)
  fsMocks.stat
    .mockReset()
    .mockResolvedValueOnce({ size: 50 * 1024 * 1024 })
    .mockResolvedValueOnce({ size: 3 * 1024 * 1024 })
  execaMock.mockResolvedValue({})
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

/** @returns {string[]} */
const loggedLines = () => logSpy.mock.calls.map((call) => String(call[0]))

describe('convertVideo output path', () => {
  it('replaces only the last extension of a dotted file name', async () => {
    const result = await convertVideo({ input: '/video/clip.final.mp4' })
    expect(result.output).toBe('/video/clip.final.m4a')
  })

  it('keeps dots in directory names', async () => {
    const result = await convertVideo({ input: '/media.v2/clip.mp4' })
    expect(result.output).toBe('/media.v2/clip.m4a')
  })
})

describe('convertVideo bitrate warning', () => {
  it('warns about an unusual bitrate but still converts', async () => {
    const result = await convertVideo({ input: '/a.mp4', bitrate: '100k' })
    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(String(warnSpy.mock.calls[0]?.[0])).toContain('100k')
    expect(result.output).toBe('/a.m4a')
  })

  for (const bitrate of ['64k', '96k', '128k', '192k', '256k', '320k']) {
    it(`does not warn for the common bitrate ${bitrate}`, async () => {
      await convertVideo({ input: '/a.mp4', bitrate })
      expect(warnSpy).not.toHaveBeenCalled()
    })
  }

  it('does not warn for the default bitrate', async () => {
    await convertVideo({ input: '/a.mp4' })
    expect(warnSpy).not.toHaveBeenCalled()
  })
})

describe('convertVideo progress output', () => {
  it('reports the conversion settings before running ffmpeg', async () => {
    await convertVideo({
      input: '/in/clip.mp4',
      output: '/out/clip.m4a',
      bitrate: '192k',
      quality: 1.5,
      profile: 'aac_he',
    })
    const lines = loggedLines()
    expect(lines.some((line) => line.includes('Converting'))).toBe(true)
    expect(lines.some((line) => line.includes('/in/clip.mp4'))).toBe(true)
    expect(lines.some((line) => line.includes('/out/clip.m4a'))).toBe(true)
    expect(lines.some((line) => line.includes('192k'))).toBe(true)
    expect(lines.some((line) => line.includes('1.5'))).toBe(true)
    expect(lines.some((line) => line.includes('aac_he'))).toBe(true)
  })

  it('reports completion with both file sizes', async () => {
    await convertVideo({ input: '/a.mp4' })
    const lines = loggedLines()
    expect(lines.some((line) => line.includes('Conversion complete'))).toBe(true)
    expect(lines.some((line) => line.includes('50 MB'))).toBe(true)
    expect(lines.some((line) => line.includes('3 MB'))).toBe(true)
  })

  it('does not report completion when ffmpeg fails', async () => {
    execaMock.mockRejectedValueOnce(new Error('boom'))
    await expect(convertVideo({ input: '/a.mp4' })).rejects.toThrow('FFmpeg error: boom')
    expect(loggedLines().some((line) => line.includes('Conversion complete'))).toBe(false)
  })
})
