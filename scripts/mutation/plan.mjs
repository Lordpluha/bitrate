#!/usr/bin/env node
/**
 * Prints the CI matrix of mutation jobs as JSON: `node scripts/mutation/plan.mjs <mode> [base]`.
 * Modes are those of plan-jobs.mjs; `all` needs no base. A third argument keeps one workspace.
 * Run from the repository root.
 */
import { globSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { planJobs } from './plan-jobs.mjs'
import { readChangedLines } from './read-changed-lines.mjs'

/** Workspaces too large for one job on develop, split so each part ends well within 6 hours. */
const SHARDS = { 'apps/api': 8, 'apps/web-artists': 4, 'apps/web-player': 2 }

const [mode, base, only] = process.argv.slice(2)

const workspaces = await Promise.all(
  globSync('{apps,packages}/*/stryker.config.mjs')
    .filter((path) => !only || dirname(path) === only)
    .sort()
    .map(async (path) => {
      const workspace = dirname(path)
      const { default: config } = await import(pathToFileURL(resolve(path)).href)
      return { workspace, mutate: config.mutate, shards: SHARDS[workspace] ?? 1 }
    }),
)

const changed = mode === 'all' ? new Map() : readChangedLines(base)
console.log(JSON.stringify(planJobs({ workspaces, changed, mode })))
