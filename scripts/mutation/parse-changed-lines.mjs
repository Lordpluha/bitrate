const HUNK = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/
const NEW_FILE = /^\+\+\+ b\/(.+?)\t?$/

/**
 * Reads `git diff --unified=0` into the added or changed line ranges of each file.
 *
 * Hunk bodies are skipped by their declared length, so changed content that looks like a
 * file header is never read as one.
 */
export const parseChangedLines = (diff) => {
  const changed = new Map()
  const lines = diff.split('\n')
  let path

  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith('+++ ')) path = NEW_FILE.exec(lines[i])?.[1]

    const hunk = HUNK.exec(lines[i])
    if (!hunk) continue

    const [, removed = '1', start, added = '1'] = hunk
    i += Number(removed) + Number(added)
    if (!path || Number(added) === 0) continue

    const range = { start: Number(start), end: Number(start) + Number(added) - 1 }
    changed.set(path, [...(changed.get(path) ?? []), range])
  }

  return changed
}
