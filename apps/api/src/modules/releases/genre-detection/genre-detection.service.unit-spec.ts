import { access } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { AppConfig } from '@common/config'
import type { StorageService } from '@infra/storage/storage.types'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { downloadObjectToFile } from '@modules/tracks/shared'
import { Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep } from 'jest-mock-extended'
import { classifyGenres } from './classify-genres'
import { GenreDetectionService } from './genre-detection.service'

jest.mock('./classify-genres', () => ({ classifyGenres: jest.fn() }))
jest.mock('@modules/tracks/shared', () => ({
  ...jest.requireActual<typeof import('@modules/tracks/shared')>('@modules/tracks/shared'),
  downloadObjectToFile: jest.fn(),
}))

const KEY = 'release-masters/owner/new.wav'
const classify = jest.mocked(classifyGenres)
const download = jest.mocked(downloadObjectToFile)

describe('GenreDetectionService.detectNext', () => {
  const storage = mockDeep<StorageService>()
  const drafts = prismaMock.artistTrackDraft
  const config = new ConfigService<AppConfig, true>({ GENRE_DETECTION_MODEL_PATH: '/m.onnx' })
  let service: GenreDetectionService
  let log: jest.SpiedFunction<Logger['log']>
  let warn: jest.SpiedFunction<Logger['warn']>

  beforeEach(() => {
    resetPrismaMock()
    classify.mockReset().mockResolvedValue(['House', 'EDM'])
    download.mockReset().mockResolvedValue()
    log = jest.spyOn(Logger.prototype, 'log').mockReturnValue()
    warn = jest.spyOn(Logger.prototype, 'warn').mockReturnValue()
    drafts.findFirst.mockResolvedValue({ id: 'r1', audioKey: KEY, duration: 200 } as never)
    drafts.updateMany.mockResolvedValue({ count: 1 })
    service = new GenreDetectionService(prismaMock, storage, config)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('looks for the newest unheard master on a live draft release', async () => {
    drafts.findFirst.mockResolvedValue(null)
    await expect(service.detectNext()).resolves.toBe(false)
    expect(drafts.findFirst).toHaveBeenCalledWith({
      where: {
        genresDetectedAt: null,
        audioKey: { not: null },
        deletedAt: null,
        release: { status: 'DRAFT', deletedAt: null },
      },
      orderBy: { updatedAt: 'desc' },
      select: { id: true, audioKey: true, duration: true },
    })
    expect(drafts.updateMany).not.toHaveBeenCalled()
  })

  it('claims the master, listens to it and stores the genres for that master only', async () => {
    await expect(service.detectNext()).resolves.toBe(true)
    expect(drafts.updateMany.mock.calls).toEqual([
      [
        {
          where: { id: 'r1', audioKey: KEY, genresDetectedAt: null, deletedAt: null },
          data: { genresDetectedAt: expect.any(Date) },
        },
      ],
      [
        {
          where: { id: 'r1', audioKey: KEY, deletedAt: null },
          data: { detectedGenres: ['House', 'EDM'] },
        },
      ],
    ])
    const path = download.mock.calls[0]?.[2] ?? ''
    expect(path).toMatch(/\/genres-[^/]+\/master$/)
    expect(download).toHaveBeenCalledWith(storage, KEY, path)
    expect(classify).toHaveBeenCalledWith('/m.onnx', path, 200)
    await expect(access(dirname(path))).rejects.toThrow('ENOENT')
    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(/^Heard House, EDM in recording r1 \(\d{1,4} ms\)$/),
    )
  })

  it('leaves a recording another worker claimed', async () => {
    drafts.updateMany.mockResolvedValue({ count: 0 })
    await expect(service.detectNext()).resolves.toBe(true)
    expect(download).not.toHaveBeenCalled()
    expect(drafts.updateMany).toHaveBeenCalledTimes(1)
  })

  it('says so when it recognised nothing', async () => {
    classify.mockResolvedValue([])
    await service.detectNext()
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Heard no genre in recording r1'))
  })

  it('gives up on a master it cannot read and cleans up', async () => {
    classify.mockRejectedValue(new Error('bad audio'))
    await expect(service.detectNext()).resolves.toBe(true)
    expect(warn).toHaveBeenCalledWith('Genre detection of recording r1 failed: Error: bad audio')
    expect(drafts.updateMany).toHaveBeenCalledTimes(1)
    await expect(access(dirname(download.mock.calls[0]?.[2] ?? ''))).rejects.toThrow('ENOENT')
  })
})
