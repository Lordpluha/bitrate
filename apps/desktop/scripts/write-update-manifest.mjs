/*
 * Writes latest.json for a release: node write-update-manifest.mjs <tag> <dir of .sig files> <out>
 * Run by .github/workflows/release_apps_reusable.yml after every platform has been built.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildUpdateManifest } from './updateManifest.mjs'

const [tag, directory, output] = process.argv.slice(2)
const repository = process.env.GITHUB_REPOSITORY
if (!tag || !directory || !output || !repository) {
  throw new Error('usage: GITHUB_REPOSITORY=owner/repo write-update-manifest.mjs <tag> <dir> <out>')
}

const signatures = Object.fromEntries(
  readdirSync(directory)
    .filter((name) => name.endsWith('.sig'))
    .map((name) => [name, readFileSync(join(directory, name), 'utf8')]),
)
const manifest = buildUpdateManifest({ tag, repository, signatures })
writeFileSync(output, `${JSON.stringify(manifest, null, 2)}\n`)
console.log(`${output}: ${manifest.version}, ${Object.keys(manifest.platforms).length} targets`)
