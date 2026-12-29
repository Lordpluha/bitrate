import type { StorageService } from '@infra/storage/storage.types'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { getAudioGenerationRoot } from '../shared/audio-storage-keys'
import { removeReplacedGenerations, servedGenerationRoots } from './generation-cleanup'

const OLD_ROOT = getAudioGenerationRoot('track-1', 'track.mp3')
const NEW_ROOT = getAudioGenerationRoot('track-1', 'track.mp3', 'a1b2c3d4e5f60718')

/** A bucket that deletes by plain key prefix, as S3 does: no notion of folders. */
function bucketWith(keys: string[]) {
  const objects = new Set(keys)
  const deletePrefix = jest.fn((prefix: string) => {
    for (const key of objects) if (key.startsWith(prefix)) objects.delete(key)
    return Promise.resolve()
  })
  return { objects, deletePrefix, storage: { deletePrefix } as unknown as StorageService }
}

describe('generation cleanup (#744)', () => {
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
  })

  it('lists each served generation once and ignores keys outside a generation', async () => {
    prisma.trackFile.findMany.mockResolvedValue([
      { url: `${OLD_ROOT}/cmaf/128.m4a` },
      { url: `${OLD_ROOT}/cmaf/192.m4a` },
      { url: 'masters/track.mp3' },
    ] as never)

    await expect(servedGenerationRoots(prisma, 'track-1')).resolves.toEqual([OLD_ROOT])
    expect(prisma.trackFile.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { trackId: 'track-1' } }),
    )
  })

  it('keeps the new generation of the same source, whose folder name extends the old one', async () => {
    const { objects, storage } = bucketWith([
      `${OLD_ROOT}/cmaf/128.m4a`,
      `${NEW_ROOT}/cmaf/128.m4a`,
    ])

    await removeReplacedGenerations(storage, [OLD_ROOT], NEW_ROOT)

    expect([...objects]).toEqual([`${NEW_ROOT}/cmaf/128.m4a`])
  })

  it('never removes the generation being served now', async () => {
    const { objects, storage } = bucketWith([`${NEW_ROOT}/cmaf/128.m4a`])

    await removeReplacedGenerations(storage, [NEW_ROOT], NEW_ROOT)

    expect(objects.size).toBe(1)
  })

  it('goes on to the next generation when storage refuses one', async () => {
    const other = getAudioGenerationRoot('track-1', 'older.mp3')
    const { objects, deletePrefix, storage } = bucketWith([`${other}/cmaf/128.m4a`])
    deletePrefix.mockRejectedValueOnce(new Error('storage down'))

    await removeReplacedGenerations(storage, [OLD_ROOT, other], NEW_ROOT)

    expect(objects.size).toBe(0)
  })
})
