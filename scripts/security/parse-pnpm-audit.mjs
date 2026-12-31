/** Reads `pnpm audit --json`. Accepted advisories (`auditConfig.ignoreGhsas`) are not in it. */
export const parsePnpmAudit = (report) => {
  if (!report?.advisories)
    throw new Error(`Unexpected pnpm audit output: ${JSON.stringify(report)}`)
  return Object.values(report.advisories).map((advisory) => ({
    severity: advisory.severity === 'moderate' ? 'medium' : advisory.severity,
    title: advisory.title,
    where: `${advisory.module_name}@${[...new Set(advisory.findings.map(({ version }) => version))].join(', ')}`,
    fix: advisory.patched_versions ?? '',
    url: advisory.url,
  }))
}
