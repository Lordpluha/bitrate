import { execFileSync } from 'node:child_process'
import { parseChangedLines } from './parse-changed-lines.mjs'

/** Lines changed since the merge base with `base`, uncommitted edits included. */
export const readChangedLines = (base) => {
  const git = (...args) =>
    execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
  const mergeBase = git('merge-base', base, 'HEAD').trim()

  return parseChangedLines(
    git(
      ...['-c', 'core.quotePath=false', 'diff', '--unified=0', '--no-color', '--no-ext-diff'],
      ...['--no-relative', '--src-prefix=a/', '--dst-prefix=b/', '-M', mergeBase],
    ),
  )
}
