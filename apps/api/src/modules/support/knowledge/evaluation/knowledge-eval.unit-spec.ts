import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import type { Embedder } from '@bitrate/support-core'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { EvalQuestion } from './evaluate-retrieval'
import {
  type CreateEvalEmbedder,
  DEFAULT_EMBED_MODEL,
  DEFAULT_KNOWLEDGE_DIR,
  runKnowledgeEval,
} from './knowledge-eval'

jest.mock('../load-support-core', () => ({
  loadSupportCore: async () => jest.requireActual('@bitrate/support-core'),
}))

const deleteAccount = [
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

/** Texts about deleting point one way, everything else is a zero vector that matches nothing. */
const keywordEmbedder: Embedder = {
  provider: 'test',
  modelId: 'keywords',
  embed: async (texts) => texts.map((text) => (/delete/i.test(text) ? [1, 0] : [0, 0])),
}

async function put(root: string, path: string, content: string) {
  await mkdir(dirname(join(root, path)), { recursive: true })
  await writeFile(join(root, path), content)
}

describe('runKnowledgeEval', () => {
  let root: string
  let questionsPath: string
  let lines: string[]
  let errors: string[]
  let createEmbedder: jest.Mock<CreateEvalEmbedder>
  const output = {
    log: (line: string) => lines.push(line),
    error: (line: string) => errors.push(line),
  }

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'support-eval-'))
    await put(root, 'help/listener/en/delete-account.md', deleteAccount)
    questionsPath = join(root, 'questions.json')
    lines = []
    errors = []
    createEmbedder = jest.fn<CreateEvalEmbedder>(async () => keywordEmbedder)
  })

  afterEach(async () => {
    await rm(root, { recursive: true, force: true })
  })

  async function run(questions: EvalQuestion[], env: Record<string, string> = {}) {
    await writeFile(questionsPath, JSON.stringify(questions))
    return runKnowledgeEval({
      env: { OPENAI_API_KEY: 'sk-test', SUPPORT_KNOWLEDGE_DIR: root, ...env },
      questionsPath,
      createEmbedder,
      output,
    })
  }

  it('passes and reports the hit rate when every question finds its article', async () => {
    const code = await run(
      [
        {
          question: 'How do I delete my account?',
          audience: 'listener',
          locale: 'en',
          expect: 'delete-account',
        },
        { question: 'What is the weather?', audience: 'listener', locale: 'en', expect: null },
      ],
      { SUPPORT_EMBED_MODEL: 'openai:other-model' },
    )

    expect(code).toBe(0)
    expect(createEmbedder).toHaveBeenCalledWith('sk-test', 'openai:other-model')
    expect(lines).toEqual([
      `1 chunks from ${root}, 2 questions, model openai:other-model`,
      'Hit rate 100.0 % of 1 (required 90 %)',
      'PASS',
    ])
    expect(errors).toEqual([])
  })

  it('fails and lists every miss and every off-topic hit', async () => {
    const code = await run([
      {
        question: 'Remove my profile',
        audience: 'listener',
        locale: 'en',
        expect: 'delete-account',
      },
      { question: 'Delete the internet', audience: 'listener', locale: 'en', expect: null },
    ])

    expect(code).toBe(1)
    expect(lines.slice(1)).toEqual([
      'Hit rate 0.0 % of 1 (required 90 %)',
      'MISS  [listener/en] "Remove my profile": expected delete-account, found nothing',
      'LEAK  [listener/en] "Delete the internet": expected nothing, found delete-account',
      'FAIL',
    ])
  })

  it('refuses to run without OPENAI_API_KEY', async () => {
    const code = await run([], { OPENAI_API_KEY: '' })

    expect(code).toBe(1)
    expect(errors).toEqual([
      'OPENAI_API_KEY is not set; the evaluation needs it for the embedding model.',
    ])
    expect(createEmbedder).not.toHaveBeenCalled()
  })

  it('refuses a question set that expects articles the sources do not have', async () => {
    const code = await run([
      {
        question: 'How do I delete my account?',
        audience: 'listener',
        locale: 'en',
        expect: 'delete-account',
      },
      {
        question: 'Where are my royalties?',
        audience: 'artist',
        locale: 'en',
        expect: 'royalties',
      },
      { question: 'Can I get a refund?', audience: 'listener', locale: 'pl', expect: 'refunds' },
    ])

    expect(code).toBe(1)
    expect(errors).toEqual(['Questions expect unknown articles: royalties, refunds'])
    expect(createEmbedder).not.toHaveBeenCalled()
  })

  it('rejects a question file with an unknown audience', async () => {
    await writeFile(
      questionsPath,
      JSON.stringify([{ question: 'Hi', audience: 'admin', locale: 'en', expect: null }]),
    )

    await expect(
      runKnowledgeEval({
        env: { OPENAI_API_KEY: 'sk-test' },
        questionsPath,
        createEmbedder,
        output,
      }),
    ).rejects.toThrow('audience')
  })

  it('uses the default model and the docs folder next to the API when they are not set', async () => {
    await writeFile(
      questionsPath,
      JSON.stringify([{ question: 'Hi', audience: 'listener', locale: 'en', expect: null }]),
    )

    await runKnowledgeEval({
      env: { OPENAI_API_KEY: 'sk-test' },
      questionsPath,
      createEmbedder,
      output,
    })

    expect(createEmbedder).toHaveBeenCalledWith('sk-test', DEFAULT_EMBED_MODEL)
    expect(lines[0]).toContain(`chunks from ${resolve(DEFAULT_KNOWLEDGE_DIR)}, 1 questions`)
  })
})
