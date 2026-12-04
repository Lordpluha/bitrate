#!/usr/bin/env node
/**
 * Final verdict of a CI run: merges the Stryker reports under a directory by workspace and fails
 * when any workspace is below the minimum. `node scripts/mutation/score.mjs <reports-dir>`
 *
 * Expects `<reports-dir>/<workspace slug>[-<shard>]/mutation.json`, the artifacts' layout.
 */
import { appendFileSync, globSync, readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { describeVerdict } from './describe-verdict.mjs'
import { judgeScore } from './judge-score.mjs'

const [reportsDir] = process.argv.slice(2)
const mutants = new Map()

for (const path of globSync(join(reportsDir, '*/mutation.json')).sort()) {
  const workspace = basename(dirname(path)).replace(/-\d+$/, '')
  const { files } = JSON.parse(readFileSync(path, 'utf8'))
  const found = Object.values(files).flatMap((file) => file.mutants)
  mutants.set(workspace, [...(mutants.get(workspace) ?? []), ...found])
}

const verdicts = [...mutants].map(([workspace, found]) => [workspace, judgeScore(found)])
const rows = verdicts.map(
  ([workspace, verdict]) => `| ${workspace} | ${describeVerdict(verdict)} |`,
)
const summary = ['| Workspace | Mutation score |', '|---|---|', ...rows, ''].join('\n')

console.log(summary)
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary)
if (verdicts.some(([, { outcome }]) => outcome === 'failed')) process.exitCode = 1
