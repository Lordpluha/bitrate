import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeRendition, fileHandle } from './__fixtures__/cmaf-encrypt.mjs'

const fsMocks = vi.hoisted(() => ({
  mkdir: vi.fn(),
  copyFile: vi.fn(),
  rm: vi.fn(),
  open: vi.fn(),
}))
const execaMock = vi.hoisted(() => vi.fn())

vi.mock('node:fs/promises', () => ({ default: fsMocks }))
vi.mock('execa', () => ({ execa: execaMock }))
vi.mock('./packager-path.mjs', () => ({ packagerPath: () => '/fake/packager' }))

import { encryptCmafRenditions } from './cmaf-encrypt.mjs'

const KEY_ID = '0123456789abcdef0123456789abcdef'
const KEY = 'fedcba9876543210fedcba9876543210'
const RENDITIONS = [
  { bitrate: 128, path: '/clear/128.m4a' },
  { bitrate: 192, path: '/clear/192.m4a' },
]

const encrypt = (overrides = {}) =>
  encryptCmafRenditions({
    renditions: RENDITIONS,
    outputDir: '/out',
    keyId: KEY_ID,
    key: KEY,
    ...overrides,
  })

/** The packager arguments of the only run. */
const packagerArgs = () => {
  expect(execaMock).toHaveBeenCalledTimes(1)
  const [binary, args] = execaMock.mock.calls[0]
  expect(binary).toBe('/fake/packager')
  return args
}

let handles

beforeEach(() => {
  vi.clearAllMocks()
  handles = []
  fsMocks.mkdir.mockResolvedValue(undefined)
  fsMocks.copyFile.mockResolvedValue(undefined)
  fsMocks.rm.mockResolvedValue(undefined)
  fsMocks.open.mockImplementation(async () => {
    const handle = fileHandle(fakeRendition([1000, 1200]))
    handles.push(handle)
    return handle
  })
  execaMock.mockResolvedValue({})
})

describe('encryptCmafRenditions — packaging', () => {
  it('creates the output directory with its missing parents', async () => {
    await encrypt({ outputDir: '/deep/nested/out' })

    expect(fsMocks.mkdir).toHaveBeenCalledWith('/deep/nested/out', { recursive: true })
  })

  it('copies the clear source of the matching bitrate to a scratch input', async () => {
    await encrypt({ clearBitrates: [192] })

    expect(fsMocks.copyFile).toHaveBeenCalledTimes(1)
    expect(fsMocks.copyFile).toHaveBeenCalledWith('/clear/192.m4a', '/out/.192-clear-source.m4a')
    expect(packagerArgs()).toContain(
      'in=/out/.192-clear-source.m4a,stream=audio,output=/out/192-clear.m4a,skip_encryption=1',
    )
  })

  it('cuts fragments one millisecond short of the whole-frame length', async () => {
    await encrypt({ fragmentFrames: 96 })

    const args = packagerArgs()
    /** 96 frames x 1024 samples / 48000 Hz = 2.048 s, minus the 1 ms cut margin. */
    const segment = Number(args[args.indexOf('--segment_duration') + 1])
    const fragment = Number(args[args.indexOf('--fragment_duration') + 1])
    expect(segment).toBeCloseTo(2.047, 9)
    expect(fragment).toBeCloseTo(2.047, 9)
  })

  it('removes the scratch inputs, tolerating ones already gone', async () => {
    await encrypt({ clearBitrates: [128] })

    expect(fsMocks.rm).toHaveBeenCalledWith('/out/.128-clear-source.m4a', { force: true })
  })

  it('removes the scratch inputs even when the packager fails', async () => {
    execaMock.mockRejectedValue(Object.assign(new Error('boom'), { exitCode: 1 }))

    await expect(encrypt({ clearBitrates: [128] })).rejects.toThrow('exited with code 1')
    expect(fsMocks.rm).toHaveBeenCalledWith('/out/.128-clear-source.m4a', { force: true })
  })

  it('closes every output file after indexing it', async () => {
    await encrypt({ clearBitrates: [128] })

    expect(handles).toHaveLength(3)
    for (const handle of handles) expect(handle.close).toHaveBeenCalledTimes(1)
  })

  it('reports encrypted and clear renditions with their byte index', async () => {
    const result = await encrypt({ clearBitrates: [128] })

    expect(result.timescale).toBe(48000)
    expect(result.durationTicks).toBe(393216)
    expect(result.renditions.map(({ path, encryption }) => [path, encryption])).toEqual([
      ['/out/128.m4a', { scheme: 'cbcs', keyId: KEY_ID }],
      ['/out/192.m4a', { scheme: 'cbcs', keyId: KEY_ID }],
      ['/out/128-clear.m4a', null],
    ])
  })

  it('fails when the packaged renditions do not share fragment boundaries', async () => {
    fsMocks.open
      .mockResolvedValueOnce(fileHandle(fakeRendition([1000, 1200])))
      .mockResolvedValueOnce(fileHandle(fakeRendition([1000, 1200, 900])))

    await expect(encrypt()).rejects.toThrow(/3 fragments, expected 2/)
  })
})
