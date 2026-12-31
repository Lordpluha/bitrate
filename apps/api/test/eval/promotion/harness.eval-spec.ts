import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from '@jest/globals'
import type { PromotionModels } from '@modules/promotion/ai/generator'
import { parseModelRef } from '@modules/promotion/ai/routing'
import { MockLanguageModelV4 } from 'ai/test'
import { CANDIDATES, JUDGE_MODEL } from './candidates'
import type { FixtureRun } from './eval-types'
import { FIXTURES } from './fixtures'
import { formatReport } from './format-report'
import { readRunMode } from './read-run-mode'
import { readTasks } from './read-tasks'
import { runFixture } from './run-fixture'
import { loadRun, saveRun } from './saved-run'
import { summariseRuns } from './summarise-runs'
import { EvalBudgetError, UsageLedger } from './usage-ledger'

const first = <T>(items: readonly T[]): T => {
  const [item] = items
  if (item === undefined) throw new Error('The eval needs candidates and fixtures')
  return item
}
const candidate = first(CANDIDATES)
const fixture = first(FIXTURES)

const step = (offsetDays: number, title: string) => ({
  offsetDays,
  kind: 'ACTION',
  channels: [],
  title,
  body: 'Do it in your own words.',
})
const PLAN = { steps: [step(-7, 'Share a hook'), step(0, 'Tell friends'), step(7, 'Say thanks')] }
const COPY = { posts: [{ channel: 'INSTAGRAM', text: 'Afterglow is coming.', hashtags: [] }] }
const TRANSLATION = { text: 'Afterglow, Luma Vale. Bitrate. #newmusic #outsoon' }
const REASONS = { plan: 'Too many steps.', copy: 'Fine.', uk: 'Stiff.', pl: 'Stiff.' }
const SCORES = { plan: 4, copy: 5, uk: 4, pl: 3 }
const VERDICT = { ...SCORES, reasons: REASONS }
const usage = {
  inputTokens: { total: 1_000, noCache: 1_000, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 100, text: 100, reasoning: undefined },
}

/** Answers calls in order: plan, copy, uk, pl, judge (a rejected task takes two answers). */
function scripted(answers: readonly (object | Error)[]): PromotionModels {
  let call = 0
  const model = new MockLanguageModelV4({
    doGenerate: () => {
      const answer = answers[call++]
      if (answer === undefined) return Promise.reject(new Error('Unexpected model call'))
      if (answer instanceof Error) return Promise.reject(answer)
      return Promise.resolve({
        content: [{ type: 'text' as const, text: JSON.stringify(answer) }],
        finishReason: { unified: 'stop' as const, raw: undefined },
        usage,
        warnings: [],
      })
    },
  })
  const route = (id: string) => ({ primary: parseModelRef(id), fallback: null })
  return {
    routes: {
      plan: route(candidate.plan),
      copy: route(candidate.copy),
      translate: route(candidate.translate),
      check: route(JUDGE_MODEL),
    },
    languageModel: () => model,
  }
}

const run = (answers: readonly (object | Error)[], ledger = new UsageLedger(5e6)) =>
  runFixture({ candidate, fixture, models: scripted(answers), judgeModel: JUDGE_MODEL, ledger })

describe('eval harness', () => {
  it('runs every task through the production checks and keeps the judge scores', async () => {
    const ledger = new UsageLedger(5e6)
    const result = await run([PLAN, COPY, TRANSLATION, TRANSLATION, VERDICT], ledger)
    expect(result.tasks.every((task) => task.accepted && task.firstTry)).toBe(true)
    expect(result.scores).toEqual(SCORES)
    expect(result.reasons).toEqual(REASONS)
    expect(ledger.calls).toHaveLength(5)
    expect(ledger.spentMicroUsd).toBeGreaterThan(0)
  })

  it('runs only the tasks asked for and reports only those', async () => {
    expect(readTasks(undefined)).toHaveLength(4)
    expect(() => readTasks('copy,posts')).toThrow('posts')
    const result = await runFixture({
      candidate,
      fixture,
      models: scripted([COPY, VERDICT]),
      judgeModel: JUDGE_MODEL,
      ledger: new UsageLedger(5e6),
      only: readTasks('copy'),
    })
    expect(result.tasks.map((task) => task.task)).toEqual(['copy'])
    expect(result.scores).toEqual({ plan: null, copy: 5, uk: null, pl: null })
    expect(summariseRuns([result])[0]?.tasks.map((task) => task.task)).toEqual(['copy'])
  })

  it('counts a corrected answer as accepted but not at the first try', async () => {
    const invented = { posts: [{ channel: 'INSTAGRAM', text: 'Over 90,000 fans.', hashtags: [] }] }
    const result = await run([PLAN, invented, COPY, TRANSLATION, TRANSLATION, VERDICT])
    expect(result.tasks[1]).toMatchObject({ task: 'copy', accepted: true, firstTry: false })
  })

  it('records a twice-rejected translation as a failure without a score', async () => {
    const dropped = { text: 'Післясвітіння вже скоро.' }
    const result = await run([PLAN, COPY, dropped, dropped, TRANSLATION, VERDICT])
    expect(result.tasks[2]).toMatchObject({ task: 'uk', accepted: false, text: '' })
    expect(result.scores.uk).toBeNull()
    const uk = summariseRuns([result])[0]?.tasks.find((task) => task.task === 'uk')
    expect(uk).toMatchObject({ acceptedShare: 0, meanScore: null, meetsBar: false })
  })

  it('stops on a provider failure instead of blaming the model', async () => {
    await expect(run([new Error('401')])).rejects.toThrow('No model could serve')
  })

  it('keeps the drafts when the judge answers unusably twice', async () => {
    const bad = { plan: 9 }
    const result = await run([PLAN, COPY, TRANSLATION, TRANSLATION, bad, bad])
    expect(result.tasks.every((task) => task.accepted)).toBe(true)
    expect(result.scores).toEqual({ plan: null, copy: null, uk: null, pl: null })
  })

  it('resumes an interrupted run with its results and spending', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'promotion-eval-'))
    try {
      expect(loadRun(dir)).toEqual({ spentMicroUsd: 0, runs: [] })
      const runs = [await run([PLAN, COPY, TRANSLATION, TRANSLATION, VERDICT])]
      saveRun(dir, { spentMicroUsd: 4_999_999, runs }, 'interrupted')
      const saved = loadRun(dir)
      expect(saved).toEqual({ spentMicroUsd: 4_999_999, runs })
      const ledger = new UsageLedger(5e6, saved.spentMicroUsd)
      await expect(run([PLAN], ledger)).rejects.toBeInstanceOf(EvalBudgetError)
    } finally {
      rmSync(dir, { recursive: true })
    }
  })

  it('makes no call the budget may not cover', async () => {
    const ledger = new UsageLedger(1)
    await expect(run([PLAN], ledger)).rejects.toBeInstanceOf(EvalBudgetError)
    expect(ledger.calls).toHaveLength(0)
  })

  it('reports an incomplete run as such', async () => {
    const runs: FixtureRun[] = [await run([PLAN, COPY, TRANSLATION, TRANSLATION, VERDICT])]
    const report = formatReport({ runs, spentMicroUsd: 10_000, stopped: 'budget' })
    expect(report).toContain('**Incomplete run:** budget')
    expect(report).toContain('| current | plan | 1 | 100% | 100% | 4.00 | 4 |')
    expect(report).toMatch(/\| current \| pl \|.*\| no \|/)
  })

  it('spends money only with an explicit flag, a budget and a key', () => {
    expect(readRunMode({ ANTHROPIC_API_KEY: 'k', PROMOTION_EVAL_MAX_USD: '5' })).toEqual({
      paid: false,
    })
    expect(() => readRunMode({ PROMOTION_EVAL_RUN: 'yes', ANTHROPIC_API_KEY: 'k' })).toThrow(
      'PROMOTION_EVAL_MAX_USD',
    )
    expect(() => readRunMode({ PROMOTION_EVAL_RUN: 'yes', PROMOTION_EVAL_MAX_USD: '5' })).toThrow(
      'ANTHROPIC_API_KEY',
    )
  })

  it('has 15 to 20 fixtures with unique ids', () => {
    expect(FIXTURES.length).toBeGreaterThanOrEqual(15)
    expect(FIXTURES.length).toBeLessThanOrEqual(20)
    expect(new Set(FIXTURES.map((f) => f.id)).size).toBe(FIXTURES.length)
  })
})
