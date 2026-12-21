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

beforeEach(() => {
  vi.clearAllMocks()
  fsMocks.mkdir.mockResolvedValue(undefined)
  fsMocks.copyFile.mockResolvedValue(undefined)
  fsMocks.rm.mockResolvedValue(undefined)
  fsMocks.open.mockImplementation(async () => fileHandle(fakeRendition([1000, 1200])))
  execaMock.mockResolvedValue({})
})

describe('encryptCmafRenditions — key validation', () => {
  it.each([
    ['a leading extra character', `x${KEY_ID}`],
    ['a trailing extra character', `${KEY_ID}x`],
  ])('rejects a key id with %s', async (_label, keyId) => {
    await expect(encrypt({ keyId })).rejects.toThrow('keyId must be 32 hex characters')
  })

  it.each([
    ['a leading extra character', `x${KEY}`],
    ['a trailing extra character', `${KEY}x`],
  ])('rejects a key with %s', async (_label, key) => {
    await expect(encrypt({ key })).rejects.toThrow('key must be 32 hex characters')
  })
})

describe('encryptCmafRenditions — rendition validation', () => {
  it('rejects an empty rendition list before packaging anything', async () => {
    await expect(encrypt({ renditions: [] })).rejects.toThrow(
      'At least one rendition must be given',
    )
    expect(fsMocks.mkdir).not.toHaveBeenCalled()
    expect(execaMock).not.toHaveBeenCalled()
  })

  it('rejects renditions that are not an array', async () => {
    await expect(encrypt({ renditions: undefined })).rejects.toThrow(
      'At least one rendition must be given',
    )
  })
})

describe('encryptCmafRenditions — fragment length validation', () => {
  it.each([0, -3, 1.5, Number.NaN])('rejects fragmentFrames %s', async (fragmentFrames) => {
    await expect(encrypt({ fragmentFrames })).rejects.toThrow(
      'fragmentFrames must be a positive integer',
    )
    expect(execaMock).not.toHaveBeenCalled()
  })

  it('accepts a one-frame fragment', async () => {
    await expect(encrypt({ fragmentFrames: 1 })).resolves.toMatchObject({ outputDir: '/out' })
  })
})

describe('encryptCmafRenditions — clear copies validation', () => {
  it('packages no clear copy when clearBitrates is omitted', async () => {
    const result = await encrypt()

    expect(result.renditions.map((rendition) => rendition.bitrate)).toEqual([128, 192])
    expect(result.renditions.every((rendition) => rendition.encryption !== null)).toBe(true)
    expect(fsMocks.copyFile).not.toHaveBeenCalled()
  })

  it('rejects a clear bitrate that is not among the renditions', async () => {
    await expect(encrypt({ clearBitrates: [320] })).rejects.toThrow(
      'clearBitrates lists 320, which is not among the renditions',
    )
    expect(execaMock).not.toHaveBeenCalled()
  })

  it('rejects a clear bitrate missing from a single-rendition list', async () => {
    await expect(encrypt({ renditions: [RENDITIONS[0]], clearBitrates: [192] })).rejects.toThrow(
      'clearBitrates lists 192, which is not among the renditions',
    )
  })

  it('accepts a clear bitrate that matches a rendition', async () => {
    await expect(
      encrypt({ renditions: [RENDITIONS[0]], clearBitrates: [128] }),
    ).resolves.toMatchObject({ outputDir: '/out' })
  })
})
