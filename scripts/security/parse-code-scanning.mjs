/** Tools without a security level (zizmor) report the rule severity instead. */
const FROM_RULE = { error: 'high', warning: 'medium', note: 'low', none: 'low' }

/** Reads open code scanning alerts, keeping those of one analysis category. */
export const parseCodeScanning = (alerts, category) => {
  if (!Array.isArray(alerts)) throw new Error(`Unexpected alerts: ${JSON.stringify(alerts)}`)
  return alerts
    .filter((alert) => alert.most_recent_instance.category === category)
    .map(({ html_url, rule, most_recent_instance: { location, message } }) => ({
      severity: rule.security_severity_level ?? FROM_RULE[rule.severity] ?? rule.severity,
      title: `${rule.id}: ${rule.description || message.text}`,
      where: `${location.path}:${location.start_line}`,
      fix: '',
      url: html_url,
    }))
}
