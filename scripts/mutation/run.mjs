#!/usr/bin/env node
/**
 * Mutation tests of the current workspace; run through `pnpm --filter <workspace> test:mutation`.
 *
 *   --changed <ref>   mutate only lines changed since <ref> (what a pull request checks)
 *   --shard <n/total> mutate one part of the workspace's files
 *   --incremental     reuse the results in reports/mutation/incremental.json
 *   --report-only     leave the 80% decision to score.mjs (CI)
 */
import { execFileSync } from 'node:child_process'
import { globSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { Stryker } from '@stryker-mutator/core'
import { describeVerdict } from './describe-verdict.mjs'
import { escapeGlob } from './escape-glob.mjs'
import { judgeScore } from './judge-score.mjs'
import { matchesGlobs } from './matches-globs.mjs'
import { pickShard } from './pick-shard.mjs'
import { readChangedLines } from './read-changed-lines.mjs'
import { selectTargets } from './select-targets.mjs'

const { values } = parseArgs({
  options: {
    changed: { type: 'string' },
    shard: { type: 'string', default: '1/1' },
    incremental: { type: 'boolean', default: false },
    'report-only': { type: 'boolean', default: false },
  },
})

const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()
const { default: config } = await import(pathToFileURL(resolve('stryker.config.mjs')).href)

const listShard = () => {
  const [index, total] = values.shard.split('/').map(Number)
  const included = config.mutate.filter((glob) => !glob.startsWith('!'))
  const files = globSync(included).filter((file) => matchesGlobs(file, config.mutate))
  return pickShard(files.sort(), { index, total }).map(escapeGlob)
}

const mutate = values.changed
  ? selectTargets({
      changed: readChangedLines(values.changed),
      workspace: relative(root, process.cwd()),
      mutate: config.mutate,
    })
  : listShard()

if (mutate.length === 0) {
  console.log('Nothing to mutate.')
} else {
  const stryker = new Stryker({ mutate, incremental: values.incremental })
  const verdict = judgeScore(await stryker.runMutationTest())
  console.log(`Mutation score: ${describeVerdict(verdict)}`)
  if (verdict.outcome === 'failed' && !values['report-only']) process.exitCode = 1
}
