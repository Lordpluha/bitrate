import {
  chunkKnowledgeDocument,
  type KnowledgeChunk,
  type KnowledgeDocument,
  parseHelpArticle,
} from '@bitrate/support-core'
import type { KnowledgeFile } from './read-knowledge-files.js'
import { toLegalDocument } from './to-legal-document.js'

/**
 * Parses and chunks the sources with the support  Help articles go through
 * `parseHelpArticle`, which rejects drafts and mislabelled folders; legal texts through
 * the allowlist in `toLegalDocument`.
 */
export function buildKnowledgeChunks(files: readonly KnowledgeFile[]): KnowledgeChunk[] {
  return files.flatMap((file) => {
    const document = toDocument(file)
    return document ? chunkKnowledgeDocument(document) : []
  })
}

function toDocument(file: KnowledgeFile): KnowledgeDocument | undefined {
  switch (file.kind) {
    case 'help':
      return parseHelpArticle(file.path, file.raw)
    case 'legal':
      return toLegalDocument(file.path, file.raw)
  }
}
