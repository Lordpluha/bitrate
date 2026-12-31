/** The accepted advisories (`- GHSA-… # reason` lines), which `pnpm audit` leaves out. */
export const renderAccepted = (workspaceYaml) => {
  const accepted = [...workspaceYaml.matchAll(/^\s*- (GHSA-[\w-]+)(?:\s+#\s*(.+))?$/gm)]
  if (accepted.length === 0) return ''
  const rows = accepted.map(
    ([, id, reason]) =>
      `- [${id}](https://github.com/advisories/${id}): ${reason ?? 'no reason given'}`,
  )
  return `\n**Accepted, not counted above:**\n\n${rows.join('\n')}\n`
}
