import { join } from 'node:path'
import { describe, expect, it } from '@jest/globals'
import { createPromotionModels } from '@modules/promotion/ai/generator'
import { CANDIDATES, JUDGE_MODEL } from './candidates'
import { candidateTaskCeiling, judgeCeiling } from './estimate-cost'
import { FIXTURES } from './fixtures'
import { readRunMode } from './read-run-mode'
import { readTasks } from './read-tasks'
import { runFixture } from './run-fixture'
import { loadRun, saveRun } from './saved-run'
import { UsageLedger } from './usage-ledger'

const OUT_DIR = join(__dirname, 'results')
const PAID_TIMEOUT_MS = 3 * 60 * 60_000
/** What the drafts add to the judge's prompt, for the estimate only. */
const JUDGE_PROMPT_CHARS = 12_000

const mode = readRunMode(process.env)
const tasks = readTasks(process.env.PROMOTION_EVAL_TASKS)

describe('AI promotion bake-off (spec AC-16)', () => {
  it('fits a budget of a few dollars', () => {
    const total = CANDIDATES.map((candidate) => {
      const ceiling = FIXTURES.reduce(
        (sum, fixture) =>
          sum +
          judgeCeiling(JUDGE_MODEL, JUDGE_PROMPT_CHARS) +
          tasks.reduce((s, task) => s + candidateTaskCeiling(candidate, fixture, task), 0),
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
      const { spentMicroUsd, runs } = loadRun(OUT_DIR)
      const ledger = new UsageLedger(mode.capMicroUsd, spentMicroUsd)
      const save = (stopped?: string) =>
        saveRun(OUT_DIR, { spentMicroUsd: ledger.spentMicroUsd, runs }, stopped)
      try {
        // Fixture by fixture, so a run stopped by its budget still compares every candidate.
        for (const fixture of FIXTURES) {
          for (const candidate of CANDIDATES) {
            const done = runs.some(
              (run) => run.fixtureId === fixture.id && run.candidate === candidate.name,
            )
            if (done) continue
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
              await runFixture({
                candidate,
                fixture,
                models,
                judgeModel: JUDGE_MODEL,
                ledger,
                only: tasks,
              }),
            )
            // Saved every time: Ctrl+C or a closed terminal must not lose what was paid for.
            save('still running, or interrupted')
            const total = FIXTURES.length * CANDIDATES.length
            const spent = (ledger.spentMicroUsd / 1e6).toFixed(2)
            process.stdout.write(`${runs.length}/${total} done, $${spent} spent\n`)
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
