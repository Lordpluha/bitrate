import type { KnowledgeChunk, KnowledgeDocument } from '@bitrate/support-core'
import { loadSupportCore } from './load-support-core'
import type { KnowledgeFile } from './read-knowledge-files'
import { toDocsPage } from './to-docs-page'
import { toLegalDocument } from './to-legal-document'

type SupportCore = Awaited<ReturnType<typeof loadSupportCore>>

/**
 * Parses and chunks the sources with the support core. Help articles go through
 * `parseHelpArticle`, which rejects drafts and mislabelled folders; legal texts through
 * the allowlist in `toLegalDocument`; docs pages through `toDocsPage`, which skips drafts.
 */
export async function buildKnowledgeChunks(
  files: readonly KnowledgeFile[],
): Promise<KnowledgeChunk[]> {
  const core = await loadSupportCore()
  return files.flatMap((file) => {
    const document = toDocument(core, file)
    return document ? core.chunkKnowledgeDocument(document) : []
  })
}

function toDocument(core: SupportCore, file: KnowledgeFile): KnowledgeDocument | undefined {
  switch (file.kind) {
    case 'help':
      return core.parseHelpArticle(file.path, file.raw)
    case 'legal':
      return toLegalDocument(file.path, file.raw)
    case 'docs':
      return toDocsPage(file.path, file.raw)
  }
}
