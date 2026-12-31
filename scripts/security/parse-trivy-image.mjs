/** Reads `trivy image --format json`. A package without a fixed version is listed only. */
export const parseTrivyImage = (report) => {
  if (!Array.isArray(report?.Results)) throw new Error('Unexpected Trivy output: no Results')
  return report.Results.flatMap(({ Vulnerabilities }) => Vulnerabilities ?? []).map((found) => ({
    severity: found.Severity.toLowerCase(),
    title: found.VulnerabilityID,
    where: `${found.PkgName}@${found.InstalledVersion}`,
    fix: found.FixedVersion ?? '',
    url: found.PrimaryURL ?? '',
    canWait: !found.FixedVersion,
  }))
}
