#!/usr/bin/env node
/**
 * Final verdict of a CI run: merges the results run.mjs wrote by workspace and fails when any of
 * them is below the minimum, or when there are none. `node scripts/mutation/score.mjs <directory>`
 */
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describeVerdict } from './describe-verdict.mjs'
import { judgeScore } from './judge-score.mjs'

const [directory] = process.argv.slice(2)
const results = globSync(join(directory, '**/result.json'))
  .map((path) => JSON.parse(readFileSync(path, 'utf8')))
  .sort((a, b) => a.workspace.localeCompare(b.workspace))

const verdicts = [...Map.groupBy(results, ({ workspace }) => workspace)].map(
  ([workspace, shards]) => [workspace, judgeScore(shards.flatMap(({ mutants }) => mutants))],
)

console.log('| Workspace | Mutation score |\n|---|---|')
for (const [workspace, verdict] of verdicts) {
  console.log(`| ${workspace} | ${describeVerdict(verdict)} |`)
}

if (verdicts.length === 0) console.error('No mutation results found.')
if (verdicts.length === 0 || verdicts.some(([, { outcome }]) => outcome === 'failed')) {
  process.exitCode = 1
}
