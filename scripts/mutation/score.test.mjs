import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'

const score = (results) => {
  const dir = mkdtempSync(join(tmpdir(), 'mutation-'))
  for (const [path, { workspace, killed, survived }] of Object.entries(results)) {
    const mutants = [
      ...Array(killed).fill({ status: 'Killed' }),
      ...Array(survived).fill({ status: 'Survived' }),
    ]
    mkdirSync(join(dir, dirname(path)), { recursive: true })
    writeFileSync(join(dir, path), JSON.stringify({ workspace, mutants }))
  }
  return spawnSync('node', [join(import.meta.dirname, 'score.mjs'), dir], { encoding: 'utf8' })
}

test('fails on a single result, which GitHub downloads without its own directory', () => {
  const { status, stdout } = score({
    'result.json': { workspace: 'apps/api', killed: 5, survived: 5 },
  })

  assert.equal(status, 1)
  assert.match(stdout, /apps\/api \| 50\.00%/)
})

test('judges the shards of a workspace together', () => {
  const { status, stdout } = score({
    'apps-api-1/result.json': { workspace: 'apps/api', killed: 10, survived: 5 },
    'apps-api-2/result.json': { workspace: 'apps/api', killed: 15, survived: 0 },
  })

  assert.equal(status, 0)
  assert.match(stdout, /apps\/api \| 83\.33%, 25\/30/)
})

test('fails when there is no result at all', () => {
  assert.equal(score({}).status, 1)
})
