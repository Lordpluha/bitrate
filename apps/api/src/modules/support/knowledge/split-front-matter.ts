/** A page's scalar front-matter fields and the Markdown after them. */
export interface SplitPage {
  fields: ReadonlyMap<string, string>
  body: string
}

const FENCE = '---'

/** A front-matter key: letters, digits and underscores, starting the line. */
const KEY = /^\w+$/

/**
 * Splits `---` front matter off a Markdown page. Only top-level `key: value` lines are read,
 * which is all the docs pages use for routing and publishing; matching quotes around a value
 * are dropped. A page without a closed front matter is all body.
 */
export function splitFrontMatter(raw: string): SplitPage {
  const lines = raw.split('\n')
  const end = lines[0] === FENCE ? lines.indexOf(FENCE, 1) : -1
  if (end === -1) return { fields: new Map(), body: raw.trim() }

  const fields = new Map<string, string>()
  for (const line of lines.slice(1, end)) {
    const colon = line.indexOf(':')
    const key = line.slice(0, colon)
    if (colon !== -1 && KEY.test(key)) fields.set(key, unquote(line.slice(colon + 1).trim()))
  }
  return {
    fields,
    body: lines
      .slice(end + 1)
      .join('\n')
      .trim(),
  }
}

function unquote(value: string): string {
  const quote = value.charAt(0)
  const quoted = (quote === '"' || quote === "'") && value.length > 1 && value.endsWith(quote)
  return quoted ? value.slice(1, -1) : value
}
