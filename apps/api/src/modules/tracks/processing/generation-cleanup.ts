import type { PrismaService } from '@infra/prisma/prisma.service'
import type { StorageService } from '@infra/storage/storage.types'
import { Logger } from '@nestjs/common'
import { generationDeletePrefix, generationRootOfKey } from '../shared/audio-storage-keys'

const logger = new Logger('GenerationCleanup', { timestamp: true })

/** The generation folders the track's published renditions are served from. */
export async function servedGenerationRoots(
  prisma: PrismaService,
  trackId: string,
): Promise<string[]> {
  const files = await prisma.trackFile.findMany({ where: { trackId }, select: { url: true } })
  const roots = files.map(({ url }) => generationRootOfKey(url))
  return [...new Set(roots.filter((root): root is string => root !== null))]
}

/**
 * Removes the generation folders a re-encryption replaced (#744), once the publish transaction
 * points the track at `currentRoot`. Leftover files are only waste, so a storage error is logged.
 */
export async function removeReplacedGenerations(
  storage: StorageService,
  previousRoots: string[],
  currentRoot: string,
): Promise<void> {
  for (const root of previousRoots) {
    if (root === currentRoot) continue
    try {
      await storage.deletePrefix(generationDeletePrefix(root))
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'unknown error'
      logger.warn(`Unable to remove replaced generation ${root}: ${reason}`)
    }
  }
}
