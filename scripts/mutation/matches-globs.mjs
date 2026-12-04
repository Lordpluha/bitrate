import { matchesGlob } from 'node:path'

/** Applies Stryker's `mutate` list in order: a later `!glob` excludes what an earlier one added. */
export const matchesGlobs = (file, globs) =>
  globs.reduce((included, glob) => {
    if (glob.startsWith('!')) return included && !matchesGlob(file, glob.slice(1))
    return included || matchesGlob(file, glob)
  }, false)
