import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from '@jest/globals'
import { createPromotionModels } from '@modules/promotion/ai/generator'
import { CANDIDATES, JUDGE_MODEL } from './candidates'
import { candidateTaskCeiling, judgeCeiling } from './estimate-cost'
import { EVAL_TASKS, type FixtureRun } from './eval-types'
import { FIXTURES } from './fixtures'
import { formatReport } from './format-report'
import { readRunMode } from './read-run-mode'
import { runFixture } from './run-fixture'
import { UsageLedger } from './usage-ledger'

const OUT_DIR = join(__dirname, 'results')
const PAID_TIMEOUT_MS = 60 * 60_000
/** What the drafts add to the judge's prompt, for the estimate only. */
const JUDGE_PROMPT_CHARS = 12_000

const mode = readRunMode(process.env)

describe('AI promotion bake-off (spec AC-16)', () => {
  it('fits a budget of a few dollars', () => {
    const total = CANDIDATES.map((candidate) => {
      const ceiling = FIXTURES.reduce(
        (sum, fixture) =>
          sum +
          judgeCeiling(JUDGE_MODEL, JUDGE_PROMPT_CHARS) +
          EVAL_TASKS.reduce((s, task) => s + candidateTaskCeiling(candidate, fixture, task), 0),
        0,
      )
      process.stdout.write(`${candidate.name}: at most $${(ceiling / 1e6).toFixed(2)}\n`)
      return ceiling
    }).reduce((sum, ceiling) => sum + ceiling, 0)
    process.stdout.write(`total: at most $${(total / 1e6).toFixed(2)}\n`)
    expect(total).toBeLessThan(15e6)
  })

  const paidIt = mode.paid ? it : it.skip
  paidIt(
    'compares the candidates and writes the report',
    async () => {
      if (!mode.paid) return
      const ledger = new UsageLedger(mode.capMicroUsd)
      const runs: FixtureRun[] = []
      const save = (stopped?: string) => {
        mkdirSync(OUT_DIR, { recursive: true })
        const report = formatReport({ runs, spentMicroUsd: ledger.spentMicroUsd, stopped })
        writeFileSync(join(OUT_DIR, 'report.md'), report)
        writeFileSync(join(OUT_DIR, 'runs.json'), JSON.stringify(runs, null, 2))
      }
      try {
        // Fixture by fixture, so a run stopped by its budget still compares every candidate.
        for (const fixture of FIXTURES) {
          for (const candidate of CANDIDATES) {
            const models = createPromotionModels(
              {
                plan: { primary: candidate.plan },
                copy: { primary: candidate.copy },
                translate: { primary: candidate.translate },
                check: { primary: JUDGE_MODEL },
              },
              { anthropicApiKey: mode.apiKey },
            )
            runs.push(
              await runFixture({ candidate, fixture, models, judgeModel: JUDGE_MODEL, ledger }),
            )
          }
        }
      } catch (error: unknown) {
        save(error instanceof Error ? error.message : 'unknown error')
        throw error
      }
      save()
      expect(runs).toHaveLength(FIXTURES.length * CANDIDATES.length)
    },
    PAID_TIMEOUT_MS,
  )
})
