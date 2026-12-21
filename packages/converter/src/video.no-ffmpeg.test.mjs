import { describe, expect, it, vi } from 'vitest'

const fsMocks = vi.hoisted(() => ({ access: vi.fn(), stat: vi.fn() }))
const execaMock = vi.hoisted(() => vi.fn())

vi.mock('node:fs/promises', () => ({ default: fsMocks }))
vi.mock('execa', () => ({ execa: execaMock }))
vi.mock('ffmpeg-static', () => ({ default: null }))

import { convertVideo } from './video.mjs'

describe('convertVideo without an FFmpeg binary', () => {
  it('fails before touching the file system or spawning ffmpeg', async () => {
    await expect(convertVideo({ input: '/video/clip.mp4' })).rejects.toThrow(
      'FFmpeg binary not found',
    )
    expect(fsMocks.access).not.toHaveBeenCalled()
    expect(execaMock).not.toHaveBeenCalled()
  })
})
