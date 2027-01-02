import { createHash } from 'node:crypto'
import { Readable } from 'node:stream'
import type { PrismaService } from '@infra/prisma/prisma.service'
import type { StorageService } from '@infra/storage/storage.types'
import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { UnprocessableEntityException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { mockDeep } from 'jest-mock-extended'
import { RELEASE_ERRORS } from './errors'
import type { StoredMaster } from './release-master'
import { assertUniqueReleaseMaster, legacyDuplicateMasterKeys } from './release-master-duplicates'

const sha = (text: string) => createHash('sha256').update(text).digest('hex')
const MASTER: StoredMaster = {
  key: 'release-masters/owner/new.wav',
  fileName: 'new.wav',
  contentType: 'audio/wav',
  sizeBytes: 3,
  sha256: sha('abc'),
  duration: 1,
  waveform: [],
  embeddedGenres: [],
}
const SCOPE = { ownerArtistId: 'owner-1', releaseId: 'release-1' }

describe('legacyDuplicateMasterKeys', () => {
  const prisma = mockDeep<PrismaService>()
  const storage = mockDeep<StorageService>()
  const logger = { warn: jest.fn() }

  afterEach(() => {
    jest.resetAllMocks()
  })

  function candidates(...keys: (string | null)[]) {
    prisma.artistTrackDraft.findMany.mockResolvedValue(
      keys.map((audioKey) => ({ audioKey })) as never,
    )
  }

  function objects(bodies: Record<string, string>) {
    storage.getObjectStream.mockImplementation((key) => {
      const body = bodies[key]
      if (body === undefined) return Promise.reject(new Error(`missing ${key}`))
      return Promise.resolve({ stream: Readable.from([Buffer.from(body)]) })
    })
  }

  it('looks only at unhashed live masters of the same size in the release', async () => {
    candidates()

    await legacyDuplicateMasterKeys(prisma, storage, SCOPE, MASTER, logger)

    expect(prisma.artistTrackDraft.findMany).toHaveBeenCalledWith({
      where: {
        ownerArtistId: 'owner-1',
        releaseId: 'release-1',
        release: { deletedAt: null },
        deletedAt: null,
        audioKey: { not: null },
        audioSha256: null,
        audioSizeBytes: 3,
      },
      select: { audioKey: true },
    })
  })

  it('leaves out the recording being replaced', async () => {
    candidates()

    await legacyDuplicateMasterKeys(
      prisma,
      storage,
      { ...SCOPE, excludingId: 'rec-1' },
      MASTER,
      logger,
    )

    expect(prisma.artistTrackDraft.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ id: { not: 'rec-1' } }) }),
    )
  })

  it('returns only the keys whose content matches and stores every computed checksum', async () => {
    candidates('legacy/same.wav', 'legacy/other.wav')
    objects({ 'legacy/same.wav': 'abc', 'legacy/other.wav': 'xyz' })

    await expect(
      legacyDuplicateMasterKeys(prisma, storage, SCOPE, MASTER, logger),
    ).resolves.toEqual(['legacy/same.wav'])
    expect(prisma.artistTrackDraft.updateMany).toHaveBeenCalledWith({
      where: { audioKey: 'legacy/same.wav', audioSha256: null },
      data: { audioSha256: sha('abc') },
    })
    expect(prisma.artistTrackDraft.updateMany).toHaveBeenCalledWith({
      where: { audioKey: 'legacy/other.wav', audioSha256: null },
      data: { audioSha256: sha('xyz') },
    })
  })

  it('skips a candidate without a key without touching storage', async () => {
    candidates(null)

    await expect(
      legacyDuplicateMasterKeys(prisma, storage, SCOPE, MASTER, logger),
    ).resolves.toEqual([])
    expect(storage.getObjectStream).not.toHaveBeenCalled()
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it('warns about and skips an unreadable master, then checks the rest', async () => {
    candidates('legacy/gone.wav', 'legacy/same.wav')
    objects({ 'legacy/same.wav': 'abc' })

    await expect(
      legacyDuplicateMasterKeys(prisma, storage, SCOPE, MASTER, logger),
    ).resolves.toEqual(['legacy/same.wav'])
    expect(logger.warn).toHaveBeenCalledTimes(1)
    expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('legacy/gone.wav'))
    expect(prisma.artistTrackDraft.updateMany).toHaveBeenCalledTimes(1)
  })
})

describe('assertUniqueReleaseMaster', () => {
  const tx = mockDeep<Prisma.TransactionClient>()

  afterEach(() => {
    jest.resetAllMocks()
  })

  it('passes when no live recording in the release has the same master', async () => {
    tx.artistTrackDraft.findMany.mockResolvedValue([])

    await expect(assertUniqueReleaseMaster(tx, SCOPE, MASTER, [])).resolves.toBeUndefined()
    expect(tx.artistTrackDraft.findMany).toHaveBeenCalledWith({
      where: {
        ownerArtistId: 'owner-1',
        releaseId: 'release-1',
        deletedAt: null,
        OR: [{ audioSha256: MASTER.sha256 }],
      },
      select: { id: true },
      take: 1,
    })
  })

  it('also matches legacy duplicates and leaves out the replaced recording', async () => {
    tx.artistTrackDraft.findMany.mockResolvedValue([])

    await assertUniqueReleaseMaster(tx, { ...SCOPE, excludingId: 'rec-1' }, MASTER, [
      'legacy/a.wav',
    ])

    expect(tx.artistTrackDraft.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: { not: 'rec-1' },
          OR: [{ audioSha256: MASTER.sha256 }, { audioKey: { in: ['legacy/a.wav'] } }],
        }),
      }),
    )
  })

  it('rejects a duplicate master', async () => {
    tx.artistTrackDraft.findMany.mockResolvedValue([{ id: 'rec-2' }] as never)

    const check = assertUniqueReleaseMaster(tx, SCOPE, MASTER, [])

    await expect(check).rejects.toBeInstanceOf(UnprocessableEntityException)
    await expect(check).rejects.toThrow(RELEASE_ERRORS.AUDIO_DUPLICATE)
  })
})
