/**
 * Turns a scanner's result into a check that is either green or red, with every finding in the
 * job summary. High and critical findings fail it.
 *
 *   node scripts/security/check.mjs npm
 *   node scripts/security/check.mjs code-scanning <tool> <category>   (needs GH_TOKEN)
 *   node scripts/security/check.mjs image <name> <trivy.json>
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { appendFileSync, readFileSync } from 'node:fs'
import { judgeFindings } from './judge-findings.mjs'
import { parseCodeScanning } from './parse-code-scanning.mjs'
import { parsePnpmAudit } from './parse-pnpm-audit.mjs'
import { parseTrivyImage } from './parse-trivy-image.mjs'
import { renderAccepted } from './render-accepted.mjs'
import { renderSummary } from './render-summary.mjs'

const MAX_OUTPUT = 256 * 1024 * 1024
/** GitHub shows at most ten annotations of a kind per step. */
const MAX_ANNOTATIONS = 10

const readNpm = () => {
  /* the exit code is 1 whenever anything is found, so only the output tells a failure apart */
  const { stdout } = spawnSync('pnpm', ['audit', '--json'], {
    encoding: 'utf8',
    maxBuffer: MAX_OUTPUT,
  })
  return parsePnpmAudit(JSON.parse(stdout))
}

/** An upload that never happened has no alerts either, and that must not look like a pass. */
const assertScanned = (tool, category) => {
  const { GITHUB_REPOSITORY, GITHUB_REF, GITHUB_SHA } = process.env
  const query = new URLSearchParams({ per_page: '100', tool_name: tool, ref: GITHUB_REF })
  const path = `repos/${GITHUB_REPOSITORY}/code-scanning/analyses?${query}`
  const analyses = JSON.parse(execFileSync('gh', ['api', path], { encoding: 'utf8' }))
  if (!analyses.some((one) => one.category === category && one.commit_sha === GITHUB_SHA)) {
    throw new Error(`No ${tool} analysis (${category}) was uploaded for ${GITHUB_SHA}`)
  }
}

const readCodeScanning = (tool, category) => {
  const { GITHUB_REPOSITORY, GITHUB_REF } = process.env
  const query = new URLSearchParams({
    state: 'open',
    per_page: '100',
    tool_name: tool,
    ref: GITHUB_REF,
  })
  const path = `repos/${GITHUB_REPOSITORY}/code-scanning/alerts?${query}`
  assertScanned(tool, category)
  /* one compact alert per line, whatever the number of pages */
  const lines = execFileSync('gh', ['api', '--paginate', '--jq', '.[]', path], {
    encoding: 'utf8',
    maxBuffer: MAX_OUTPUT,
  })
  const alerts = lines.split('\n').filter(Boolean)
  return parseCodeScanning(
    alerts.map((line) => JSON.parse(line)),
    category,
  )
}

const [kind, name = '', source = ''] = process.argv.slice(2)
const readers = {
  npm: () => readNpm(),
  'code-scanning': () => readCodeScanning(name, source),
  image: () => parseTrivyImage(JSON.parse(readFileSync(source, 'utf8'))),
}
if (!Object.hasOwn(readers, kind)) throw new Error(`Unknown check: ${kind}`)

const verdict = judgeFindings(readers[kind]())
let summary = renderSummary(name || kind, verdict)
if (kind === 'npm') summary += renderAccepted(readFileSync('pnpm-workspace.yaml', 'utf8'))
console.log(summary)
const { GITHUB_STEP_SUMMARY } = process.env
if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, summary)
for (const { severity, where, title, fix } of verdict.blocking.slice(0, MAX_ANNOTATIONS)) {
  console.log(
    `::error title=${severity} vulnerability::${where} ${title.replaceAll('\n', ' ')}${fix && ` (fixed in ${fix})`}`,
  )
}
process.exitCode = verdict.blocking.length ? 1 : 0
