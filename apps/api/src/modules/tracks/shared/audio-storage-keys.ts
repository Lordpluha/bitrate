import { createHash } from 'node:crypto'

/** Length keeps object keys compact while retaining 64 bits of collision resistance. */
const GENERATION_HASH_LENGTH = 16

/** A generation salt is lowercase hex; anything else is ignored rather than put into a key. */
const GENERATION_SALT = /^[0-9a-f]{8,32}$/

/** Returns an opaque, path-safe identifier for one immutable source upload. */
function getAudioGeneration(sourceFileName: string): string {
  return createHash('sha256').update(sourceFileName).digest('hex').slice(0, GENERATION_HASH_LENGTH)
}

/**
 * Builds the immutable root used by every artifact generated from one source upload. A `salt`
 * gives a re-encryption of the same source its own folder, so the files being served are never
 * overwritten (#744).
 */
export function getAudioGenerationRoot(
  trackId: string,
  sourceFileName: string,
  salt?: string,
): string {
  const generation = getAudioGeneration(sourceFileName)
  const suffix = salt && GENERATION_SALT.test(salt) ? `-${salt}` : ''
  return `tracks/${trackId}/generations/${generation}${suffix}`
}

/**
 * The prefix that deletes one generation. The trailing slash matters: a salted generation's
 * folder name starts with the plain one's, so a bare root would delete both (#744).
 */
export function generationDeletePrefix(generationRoot: string): string {
  return `${generationRoot}/`
}

/** The generation root a stored rendition key belongs to, or `null` for any other key. */
export function generationRootOfKey(key: string): string | null {
  return /^(tracks\/[^/]+\/generations\/[^/]+)\//.exec(key)?.[1] ?? null
}

/** Builds the object key of an uploaded master. Named by source file only, so it needs no stored key. */
export function getMasterKey(sourceFileName: string): string {
  return `masters/${sourceFileName}`
}
