import { describe, expect, it, vi } from 'vitest'

const fsMocks = vi.hoisted(() => ({ access: vi.fn(), mkdir: vi.fn(), open: vi.fn() }))
const execaMock = vi.hoisted(() => vi.fn())

vi.mock('node:fs/promises', () => ({ default: fsMocks }))
vi.mock('execa', () => ({ execa: execaMock }))
vi.mock('ffmpeg-static', () => ({ default: null }))

import { convertAudioToCmaf } from './cmaf.mjs'

describe('convertAudioToCmaf without an FFmpeg binary', () => {
  it('fails before touching the file system', async () => {
    await expect(
      convertAudioToCmaf({ input: '/music/track.mp3', outputDir: '/out', bitrates: [192] }),
    ).rejects.toThrow('FFmpeg binary not found')
    expect(fsMocks.access).not.toHaveBeenCalled()
    expect(execaMock).not.toHaveBeenCalled()
  })
})
