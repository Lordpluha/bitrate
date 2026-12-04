import { escapeGlob } from './escape-glob.mjs'
import { matchesGlobs } from './matches-globs.mjs'

/** The changed lines of one workspace as Stryker `mutate` entries: `src/file.ts:3-5`. */
export const selectTargets = ({ changed, workspace, mutate }) =>
  [...changed]
    .filter(([path]) => path.startsWith(`${workspace}/`))
    .map(([path, ranges]) => ({ file: path.slice(workspace.length + 1), ranges }))
    .filter(({ file }) => matchesGlobs(file, mutate))
    .flatMap(({ file, ranges }) =>
      ranges.map(({ start, end }) => `${escapeGlob(file)}:${start}-${end}`),
    )
