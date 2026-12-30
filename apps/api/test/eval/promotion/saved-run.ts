import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { FixtureRun } from './eval-types'
import { formatReport } from './format-report'

export interface SavedRun {
  spentMicroUsd: number
  runs: FixtureRun[]
}

/** What an interrupted run left in `dir`, so the next one does not pay for it again. */
export function loadRun(dir: string): SavedRun {
  const path = join(dir, 'runs.json')
  if (!existsSync(path)) return { spentMicroUsd: 0, runs: [] }
  // Written by `saveRun` only; the directory is local and git-ignored.
  return JSON.parse(readFileSync(path, 'utf8')) as SavedRun
}

export function saveRun(dir: string, saved: SavedRun, stopped?: string) {
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'report.md'), formatReport({ ...saved, stopped }))
  writeFileSync(join(dir, 'runs.json'), JSON.stringify(saved, null, 2))
}
