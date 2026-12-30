import { CANDIDATES, JUDGE_MODEL } from './candidates'
import type { FixtureRun } from './eval-types'
import { EVAL_BAR, summariseRuns } from './summarise-runs'

const percent = (share: number) => `${Math.round(share * 100)}%`
const usd = (microUsd: number) => `$${(microUsd / 1e6).toFixed(4)}`

interface ReportInput {
  runs: readonly FixtureRun[]
  spentMicroUsd: number
  /** Why the run ended early; its numbers then cover only part of the fixtures. */
  stopped?: string
}

/** The Markdown report AC-16 links to: numbers first, then every draft for a human to read. */
export function formatReport({ runs, spentMicroUsd, stopped }: ReportInput): string {
  const rows = summariseRuns(runs).flatMap(({ candidate, tasks }) =>
    tasks.map((task) =>
      [
        '',
        candidate,
        task.task,
        task.runs,
        percent(task.acceptedShare),
        percent(task.firstTryShare),
        task.meanScore?.toFixed(2) ?? 'n/a',
        task.lowestScore ?? 'n/a',
        usd(task.meanCostMicroUsd),
        task.meetsBar ? 'yes' : 'no',
        '',
      ]
        .join(' | ')
        .trim(),
    ),
  )
  const drafts = runs.flatMap((run) => [
    `### ${run.fixtureId} · ${run.candidate}`,
    ...run.tasks.map(
      (task) =>
        `**${task.task}** (score ${run.scores[task.task] ?? 'n/a'}) ${run.reasons?.[task.task] ?? ''}\n\n~~~text\n${task.text || 'REJECTED'}\n~~~`,
    ),
  ])
  return [
    '# AI promotion eval',
    ...(stopped ? [`> **Incomplete run:** ${stopped}`] : []),
    `Spent ${usd(spentMicroUsd)}, judge included. Judge: \`${JUDGE_MODEL}\`.`,
    `Bar: at least ${percent(EVAL_BAR.accepted)} accepted and a mean score of ${EVAL_BAR.meanScore}.`,
    CANDIDATES.map(
      (c) =>
        `- **${c.name}**: plan \`${c.plan}\`, copy \`${c.copy}\`, translate \`${c.translate}\``,
    ).join('\n'),
    [
      '| Candidate | Task | Runs | Accepted | First try | Mean score | Lowest | Mean cost | Meets bar |',
      '|---|---|---|---|---|---|---|---|---|',
      ...rows,
    ].join('\n'),
    '## Drafts',
    ...drafts,
    '',
  ].join('\n\n')
}
