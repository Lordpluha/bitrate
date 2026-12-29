import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { convertAudioToCmaf } from '@bitrate/converter'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { cmafResult } from './__tests__/fixtures/audio-processing.fixtures'
import { generateCmaf } from './audio-encoding'

jest.mock('@bitrate/converter', () => ({ convertAudioToCmaf: jest.fn() }))

const convertMock = convertAudioToCmaf as jest.MockedFunction<typeof convertAudioToCmaf>

let scratch: string

const encode = (bitrates: string[]) =>
  generateCmaf({
    generationRoot: 'tracks/track-1/generations/abc',
    inputPath: join(scratch, 'source.mp3'),
    temporaryRoot: scratch,
    bitrates,
  })

describe('generateCmaf bitrate labels', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    convertMock.mockResolvedValue(cmafResult as never)
    scratch = await mkdtemp(join(tmpdir(), 'audio-encoding-spec-'))
  })

  afterEach(async () => {
    await rm(scratch, { recursive: true, force: true })
  })

  it('passes `k`-suffixed labels to the converter as kbps', async () => {
    await encode(['128k', '192k'])

    expect(convertMock).toHaveBeenCalledWith(expect.objectContaining({ bitrates: [128, 192] }))
  })

  it.each([
    ['a leading k', 'k192'],
    ['zero', '0k'],
    ['a negative value', '-64k'],
    ['a fractional value', '1.5k'],
    ['a non-number', 'fast'],
  ])('rejects %s before running the converter', async (_case, label) => {
    await expect(encode([label])).rejects.toThrow(`Invalid audio bitrate: ${label}`)
    expect(convertMock).not.toHaveBeenCalled()
  })
})
