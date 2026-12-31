import { audienceOfChunkId } from '../knowledge/chunk-id.js'
import type { KnowledgeHit } from '../ports.js'
import { NO_RESULTS_MARKER } from '../prompts/markers.js'

/**
 * The search tool result the model sees: each hit inside an `<article>` tag, which the
 * system prompt declares to be data, never instructions. The tag names the audience the
 * article is for, so an answer to a messenger contact can tell listeners and artists apart.
 */
export function formatSearchResult(hits: readonly KnowledgeHit[]): string {
  if (hits.length === 0) return NO_RESULTS_MARKER
  return hits
    .map((hit, position) => {
      const audience = audienceOfChunkId(hit.chunkId)
      const audienceAttribute = audience === undefined ? '' : ` audience="${audience}"`
      return `<article index="${position + 1}" title="${escapeAttribute(hit.title)}"${audienceAttribute}>\n${hit.text}\n</article>`
    })
    .join('\n')
}

function escapeAttribute(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
}
