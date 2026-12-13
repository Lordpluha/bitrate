import type { KnowledgeAudience, Locale } from '../domain.js'
import { isKnowledgeAudience } from '../guards/is-knowledge-audience.js'

/** A chunk's id: `<audience>/<locale>/<slug>#<index>`, stable across ingests. */
export function toChunkId(
  doc: { audience: KnowledgeAudience; locale: Locale; slug: string },
  index: number,
): string {
  return `${doc.audience}/${doc.locale}/${doc.slug}#${index}`
}

/** The audience a chunk id names; `undefined` for an id of another shape. */
export function audienceOfChunkId(chunkId: string): KnowledgeAudience | undefined {
  const [audience = ''] = chunkId.split('/', 1)
  return isKnowledgeAudience(audience) ? audience : undefined
}
