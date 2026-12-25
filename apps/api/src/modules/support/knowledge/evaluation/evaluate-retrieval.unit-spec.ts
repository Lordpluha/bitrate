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

function chunk(
  slug: string,
  audience: KnowledgeChunk['audience'],
  text: string,
  locale: KnowledgeChunk['locale'] = 'en',
): KnowledgeChunk {
  return { id: `${audience}/${locale}/${slug}#0`, slug, title: slug, audience, locale, text }
}

function question(text: string, expect: string | null, locale: EvalQuestion['locale'] = 'en') {
  return { question: text, audience: 'listener', locale, expect } satisfies EvalQuestion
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
    expect(report.hitRate).toBe(1)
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
      'Delete your account': [2, 0, 0],
      'Publish a release': [0, 1, 0],
      // Lengths 2 and 3, cos = 1.8 / 6 = 0.3: below the 0.35 of DEFAULT_POLICY.
      'Remove my profile': [0.9, 0, 3 * Math.sqrt(1 - 0.09)],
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

  it('passes with exactly 90 % of the answerable questions found', async () => {
    const questions = Array.from({ length: 10 }, (_, at) =>
      question(`Delete question ${at}`, 'delete-account'),
    )
    const vectors: Record<string, number[]> = {
      'Delete your account': [1, 0, 0],
      'Publish a release': [0, 1, 0],
    }
    for (const [at, entry] of questions.entries()) {
      vectors[entry.question] = at === 0 ? [0, 0, 1] : [1, 0, 0]
    }

    const report = await evaluateRetrieval({ chunks, questions, embedder: embedderOf(vectors) })

    expect(report).toMatchObject({ passed: true, hitRate: 0.9 })
    expect(report.misses.map((miss) => miss.question)).toEqual(['Delete question 0'])
  })

  it('finds only the four best articles, best first', async () => {
    // Five relevant articles at cos 0.5 to 0.9 from the question; the weakest one is listed first.
    const scores = { e: 0.5, a: 0.9, c: 0.7, b: 0.8, d: 0.6 }
    const ranked = Object.entries(scores).map(([slug]) => chunk(slug, 'listener', `About ${slug}`))
    const vectors: Record<string, number[]> = { 'Which one?': [1, 0] }
    for (const [slug, cos] of Object.entries(scores)) {
      vectors[`About ${slug}`] = [cos, Math.sqrt(1 - cos * cos)]
    }

    const report = await evaluateRetrieval({
      chunks: ranked,
      questions: [question('Which one?', 'e')],
      embedder: embedderOf(vectors),
    })

    expect(report.misses).toEqual([expect.objectContaining({ found: ['a', 'b', 'c', 'd'] })])
  })

  it("searches the question's locale first and other locales only when it has nothing", async () => {
    const localized = [
      chunk('delete-account-en', 'listener', 'Delete your account'),
      chunk('delete-account-uk', 'listener', 'Видалити акаунт', 'uk'),
    ]
    const embedder = embedderOf({
      'Delete your account': [1, 0],
      'Видалити акаунт': [0.8, 0.6],
      'Як видалити акаунт?': [1, 0],
      'Jak usunąć konto?': [1, 0],
    })

    const report = await evaluateRetrieval({
      chunks: localized,
      questions: [
        // The English article scores higher, but a Ukrainian one is relevant.
        question('Як видалити акаунт?', 'delete-account-en', 'uk'),
        // Nothing in Polish: the search falls back to every locale.
        question('Jak usunąć konto?', 'delete-account-en', 'pl'),
      ],
      embedder,
    })

    expect(report.misses).toEqual([
      expect.objectContaining({ locale: 'uk', found: ['delete-account-uk'] }),
    ])
  })

  it('fails when the embedder returns fewer vectors than it was given texts', async () => {
    const embedder: Embedder = {
      provider: 'test',
      modelId: 'short',
      embed: async () => [[1, 0, 0]],
    }

    await expect(
      evaluateRetrieval({ chunks, questions: [question('Delete it', null)], embedder }),
    ).rejects.toThrow('The embedder returned no vector for input 1')
  })
})
