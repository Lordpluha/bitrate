import assert from 'node:assert/strict'
import { test } from 'node:test'
import { judgeFindings } from './judge-findings.mjs'
import { parseCodeScanning } from './parse-code-scanning.mjs'
import { parsePnpmAudit } from './parse-pnpm-audit.mjs'
import { parseTrivyImage } from './parse-trivy-image.mjs'
import { renderAccepted } from './render-accepted.mjs'
import { renderSummary } from './render-summary.mjs'

const advisory = (severity, patched = '>=2.0.0') => ({
  severity,
  module_name: 'pkg',
  title: 'Bad | thing',
  url: 'https://example.com/a',
  patched_versions: patched,
  findings: [{ version: '1.0.0', paths: ['a>pkg'] }],
})
const audit = (...list) => parsePnpmAudit({ advisories: Object.fromEntries(list.entries()) })

test('high and critical npm findings block, moderate and low are only listed', () => {
  const { blocking, listed } = judgeFindings(
    audit(advisory('low'), advisory('high'), advisory('moderate'), advisory('critical')),
  )
  assert.deepEqual(
    blocking.map(({ severity }) => severity),
    ['critical', 'high'],
  )
  assert.deepEqual(
    listed.map(({ severity }) => severity),
    ['medium', 'low'],
  )
})

test('an npm finding without a fix still blocks until it is accepted', () => {
  assert.equal(judgeFindings(audit(advisory('high', undefined))).blocking.length, 1)
})

test('an image finding blocks only when a fixed package exists', () => {
  const vulnerability = {
    Severity: 'HIGH',
    PkgName: 'zlib',
    InstalledVersion: '1',
    VulnerabilityID: 'CVE-1',
  }
  const findings = parseTrivyImage({
    Results: [
      {
        Vulnerabilities: [
          vulnerability,
          { ...vulnerability, VulnerabilityID: 'CVE-2', FixedVersion: '2' },
        ],
      },
      { Target: 'nothing found here' },
    ],
  })
  const { blocking, listed } = judgeFindings(findings)
  assert.deepEqual(
    blocking.map(({ title }) => title),
    ['CVE-2'],
  )
  assert.deepEqual(
    listed.map(({ title }) => title),
    ['CVE-1'],
  )
})

const alert = (rule, category) => ({
  html_url: 'https://example.com/1',
  rule: { id: 'r', description: 'Rule', ...rule },
  most_recent_instance: {
    category,
    location: { path: 'a.ts', start_line: 3 },
    message: { text: 'm' },
  },
})

test('code scanning reads the security level first and falls back to the rule severity', () => {
  const findings = parseCodeScanning(
    [
      alert({ security_severity_level: 'high', severity: 'warning' }, 'x'),
      alert({ security_severity_level: null, severity: 'error' }, 'x'),
      alert({ security_severity_level: null, severity: 'note' }, 'x'),
      alert({ security_severity_level: 'high', severity: 'error' }, 'other'),
    ],
    'x',
  )
  assert.deepEqual(
    findings.map(({ severity }) => severity),
    ['high', 'high', 'low'],
  )
  assert.equal(findings[0].where, 'a.ts:3')
})

test('an unknown severity blocks instead of disappearing', () => {
  assert.equal(judgeFindings(audit(advisory('catastrophic'))).blocking.length, 1)
})

test('a shape the parsers do not know is an error, not an empty result', () => {
  assert.throws(() => parsePnpmAudit({ error: { code: 'ERR' } }))
  assert.throws(() => parseTrivyImage({}))
  assert.throws(() => parseCodeScanning({ message: 'Not Found' }, 'x'))
})

test('the summary shows every finding, and says so when there is none', () => {
  const text = renderSummary('npm', judgeFindings(audit(advisory('high'), advisory('low'))))
  assert.match(text, /❌ npm: 1 to fix, 1 more/)
  assert.match(text, /Bad \\\| thing/)
  assert.match(renderSummary('npm', judgeFindings([])), /✅ npm: no known vulnerabilities/)
})

test('accepted advisories stay visible with their reason', () => {
  const text = renderAccepted('auditConfig:\n  ignoreGhsas:\n    - GHSA-aaaa-bbbb-cccc # no fix\n')
  assert.match(text, /GHSA-aaaa-bbbb-cccc\).*no fix/)
  assert.equal(renderAccepted('packages:\n  - apps/*\n'), '')
})
