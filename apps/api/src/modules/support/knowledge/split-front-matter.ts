/** A page's scalar front-matter fields and the Markdown after them. */
export interface SplitPage {
  fields: ReadonlyMap<string, string>
  body: string
}

/**
 * Splits `---` front matter off a Markdown page. Only `key: value` lines are read, which is
 * all the docs pages use for routing and publishing; quotes around a value are dropped.
 */
export function splitFrontMatter(raw: string): SplitPage {
  const lines = raw.split('\n')
  const end = lines[0]?.trim() === '---' ? lines.indexOf('---', 1) : -1
  if (end < 0) return { fields: new Map(), body: raw.trim() }
  const fields = new Map<string, string>()
  for (const line of lines.slice(1, end)) {
    const match = /^([A-Za-z_]+):\s*(.*)$/.exec(line)
    if (match?.[1] && match[2] !== undefined) {
      fields.set(match[1], match[2].trim().replace(/^(['"])(.*)\1$/, '$2'))
    }
  }
  return {
    fields,
    body: lines
      .slice(end + 1)
      .join('\n')
      .trim(),
  }
}
