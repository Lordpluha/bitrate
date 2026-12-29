import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeRendition, fileHandle } from './__fixtures__/cmaf-encrypt.mjs'

const fsMocks = vi.hoisted(() => ({
  access: vi.fn(),
  mkdir: vi.fn(),
  open: vi.fn(),
}))
const execaMock = vi.hoisted(() => vi.fn())

vi.mock('node:fs/promises', () => ({ default: fsMocks }))
vi.mock('execa', () => ({ execa: execaMock }))
vi.mock('ffmpeg-static', () => ({ default: '/fake/ffmpeg' }))

import { convertAudioToCmaf } from './cmaf.mjs'

const convert = (overrides = {}) =>
  convertAudioToCmaf({
    input: '/music/track.mp3',
    outputDir: '/music/track.cmaf',
    bitrates: [192],
    ...overrides,
  })

let handles

beforeEach(() => {
  vi.clearAllMocks()
  handles = []
  fsMocks.access.mockResolvedValue(undefined)
  fsMocks.mkdir.mockResolvedValue(undefined)
  fsMocks.open.mockImplementation(async () => {
    const handle = fileHandle(fakeRendition([1000, 1200]))
    handles.push(handle)
    return handle
  })
  execaMock.mockResolvedValue({})
})

describe('convertAudioToCmaf — bitrate bounds', () => {
  it.each([[32], [512]])('accepts the boundary bitrate %i kbps', async (bitrate) => {
    await expect(convert({ bitrates: [bitrate] })).resolves.toMatchObject({
      renditions: [{ bitrate }],
    })
  })

  it.each([[31], [513], [128.5]])('rejects %s kbps', async (bitrate) => {
    await expect(convert({ bitrates: [bitrate] })).rejects.toThrow(`Invalid bitrate: ${bitrate}`)
    expect(execaMock).not.toHaveBeenCalled()
  })
})

describe('convertAudioToCmaf — fragment length', () => {
  it.each([0, -2, 1.5, Number.NaN])('rejects fragmentFrames %s', async (fragmentFrames) => {
    await expect(convert({ fragmentFrames })).rejects.toThrow(
      'fragmentFrames must be a positive integer',
    )
    expect(execaMock).not.toHaveBeenCalled()
  })

  it('accepts a one-frame fragment', async () => {
    await expect(convert({ fragmentFrames: 1 })).resolves.toMatchObject({
      outputDir: '/music/track.cmaf',
    })
  })
})

describe('convertAudioToCmaf — timeout', () => {
  it.each([0, -1, Number.POSITIVE_INFINITY, Number.NaN])(
    'rejects timeoutMs %s',
    async (timeoutMs) => {
      await expect(convert({ timeoutMs })).rejects.toThrow('Timeout must be a positive number')
      expect(execaMock).not.toHaveBeenCalled()
    },
  )

  it('accepts a positive timeout', async () => {
    await expect(convert({ timeoutMs: 1 })).resolves.toMatchObject({
      outputDir: '/music/track.cmaf',
    })
  })
})

describe('convertAudioToCmaf — files', () => {
  it('creates the output directory with its missing parents', async () => {
    await convert({ outputDir: '/deep/nested/out' })

    expect(fsMocks.mkdir).toHaveBeenCalledWith('/deep/nested/out', { recursive: true })
  })

  it('closes every rendition file after indexing it', async () => {
    await convert({ bitrates: [128, 192] })

    expect(handles).toHaveLength(2)
    for (const handle of handles) expect(handle.close).toHaveBeenCalledTimes(1)
  })
})
