import type { Embedder, KnowledgeChunk } from '@bitrate/support-core'
import { describe, expect, it, jest } from '@jest/globals'
import { type EvalQuestion, evaluateRetrieval } from './evaluate-retrieval'

jest.mock('../load-support-core', () => ({
  loadSupportCore: async () => jest.requireActual('@bitrate/support-core'),
}))

/** Unit vectors per text: equal vectors score 1, orthogonal ones 0 (cosine). */
function embedderOf(vectors: Record<string, number[]>): Embedder {
  return {
    provider: 'test',
    modelId: 'lookup',
    embed: async (texts) =>
      texts.map((text) => {
        const vector = vectors[text]
        if (!vector) throw new Error(`No test vector for "${text}"`)
        return vector
      }),
  }
}

function chunk(slug: string, audience: KnowledgeChunk['audience'], text: string): KnowledgeChunk {
  return { id: `${audience}/en/${slug}#0`, slug, title: slug, audience, locale: 'en', text }
}

const chunks = [
  chunk('delete-account', 'listener', 'Delete your account'),
  chunk('publish-a-release', 'artist', 'Publish a release'),
]

describe('evaluateRetrieval', () => {
  it('passes when each question finds its article and off-topic questions find nothing', async () => {
    const questions: EvalQuestion[] = [
      {
        question: 'How do I delete my account?',
        audience: 'listener',
        locale: 'en',
        expect: 'delete-account',
      },
      { question: 'What is the weather?', audience: 'listener', locale: 'en', expect: null },
    ]
    const embedder = embedderOf({
      'Delete your account': [1, 0, 0],
      'Publish a release': [0, 1, 0],
      'How do I delete my account?': [1, 0, 0],
      'What is the weather?': [0, 0, 1],
    })

    const report = await evaluateRetrieval({ chunks, questions, embedder })

    expect(report).toMatchObject({ passed: true, hitRate: 1, misses: [], leaks: [] })
  })

  it('fails when an off-topic question finds an article', async () => {
    const questions: EvalQuestion[] = [
      {
        question: 'Show me the architecture docs',
        audience: 'listener',
        locale: 'en',
        expect: null,
      },
    ]
    const embedder = embedderOf({
      'Delete your account': [1, 0, 0],
      'Publish a release': [0, 1, 0],
      'Show me the architecture docs': [1, 0, 0],
    })

    const report = await evaluateRetrieval({ chunks, questions, embedder })

    expect(report.passed).toBe(false)
    expect(report.leaks).toEqual([expect.objectContaining({ found: ['delete-account'] })])
  })

  it('counts an article found only below the relevance threshold as a miss', async () => {
    const questions: EvalQuestion[] = [
      {
        question: 'Remove my profile',
        audience: 'listener',
        locale: 'en',
        expect: 'delete-account',
      },
      {
        question: 'Release my album',
        audience: 'artist',
        locale: 'en',
        expect: 'publish-a-release',
      },
    ]
    const embedder = embedderOf({
      'Delete your account': [1, 0, 0],
      'Publish a release': [0, 1, 0],
      // cos = 0.3, below the 0.35 of DEFAULT_POLICY.
      'Remove my profile': [0.3, 0, Math.sqrt(1 - 0.09)],
      'Release my album': [0, 1, 0],
    })

    const report = await evaluateRetrieval({ chunks, questions, embedder })

    expect(report).toMatchObject({ passed: false, hitRate: 0.5 })
    expect(report.misses).toEqual([
      expect.objectContaining({ expect: 'delete-account', found: [] }),
    ])
  })

  it('does not let a listener question find an artist article', async () => {
    const questions: EvalQuestion[] = [
      {
        question: 'Publish my release',
        audience: 'listener',
        locale: 'en',
        expect: 'publish-a-release',
      },
    ]
    const embedder = embedderOf({
      'Delete your account': [1, 0, 0],
      'Publish a release': [0, 1, 0],
      'Publish my release': [0, 1, 0],
    })

    const report = await evaluateRetrieval({ chunks, questions, embedder })

    expect(report.misses).toEqual([expect.objectContaining({ found: [] })])
  })
})
