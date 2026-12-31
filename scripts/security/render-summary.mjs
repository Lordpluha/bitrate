const cell = (text) => String(text).replaceAll('|', '\\|').replaceAll('\n', ' ')

const row = ({ severity, title, where, fix, url }) =>
  `| ${severity} | ${cell(where)} | ${url ? `[${cell(title)}](${url})` : cell(title)} | ${cell(fix) || 'none yet'} |`

const table = (findings) =>
  ['| Severity | Where | What | Fixed in |', '|---|---|---|---|', ...findings.map(row)].join('\n')

/** The job summary of one check: what fails it first, then everything else it found. */
export const renderSummary = (name, { blocking, listed }) => {
  if (blocking.length + listed.length === 0) return `### ✅ ${name}: no known vulnerabilities\n`
  const mark = blocking.length ? '❌' : '✅'
  const parts = [`### ${mark} ${name}: ${blocking.length} to fix, ${listed.length} more`]
  if (blocking.length) parts.push(table(blocking))
  if (listed.length) {
    parts.push(
      `<details><summary>${listed.length} that do not fail the check</summary>\n\n${table(listed)}\n\n</details>`,
    )
  }
  return `${parts.join('\n\n')}\n`
}
