import { describe, expect, it, jest } from '@jest/globals'
import { buildKnowledgeChunks } from './build-knowledge-chunks'
import type { KnowledgeFile } from './read-knowledge-files'

jest.mock('./load-support-core', () => ({
  loadSupportCore: async () => jest.requireActual('@bitrate/support-core'),
}))

const helpArticle = [
  '---',
  'id: delete-account',
  'title: Delete your account',
  'draft: true',
  'audience: listener',
  'locale: en',
  '---',
  '',
  'Open settings and choose Delete account.',
].join('\n')

const files: KnowledgeFile[] = [
  { kind: 'help', path: 'listener/en/delete-account.md', raw: helpArticle },
  { kind: 'legal', path: 'terms-of-use.md', raw: '---\ntitle: Terms of Use\n---\n\nBe kind.' },
]

describe('buildKnowledgeChunks', () => {
  it('chunks help articles and legal texts by their own rules', async () => {
    const chunks = await buildKnowledgeChunks(files)

    expect(chunks.map(({ slug, audience, url }) => ({ slug, audience, url }))).toEqual([
      { slug: 'delete-account', audience: 'listener', url: undefined },
      { slug: 'terms-of-use', audience: 'all', url: 'https://bitrate.me/legal/terms' },
    ])
  })
})
