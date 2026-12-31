/**
 * @typedef {object} Finding
 * @property {string} severity `critical`, `high`, `medium` or `low`; anything else blocks
 * @property {string} title
 * @property {string} where Package and version, or file and line
 * @property {string} fix What to move to; empty when no fix exists
 * @property {string} url
 * @property {boolean} [canWait] Nothing can be done about it here, so it is listed, not blocking
 */

const ORDER = ['critical', 'high', 'medium', 'low']
const rank = ({ severity }) => ORDER.indexOf(severity)

/**
 * Splits findings into the ones that fail the check (high and critical) and the ones it only
 * lists, worst first.
 * @param {Finding[]} findings
 */
export const judgeFindings = (findings) => {
  const sorted = [...findings].sort((a, b) => rank(a) - rank(b))
  const blocks = (finding) => rank(finding) < ORDER.indexOf('medium') && !finding.canWait
  return { blocking: sorted.filter(blocks), listed: sorted.filter((f) => !blocks(f)) }
}
