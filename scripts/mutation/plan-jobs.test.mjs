import assert from 'node:assert/strict'
import { test } from 'node:test'
import { planJobs } from './plan-jobs.mjs'

const workspaces = [
  { workspace: 'apps/api', mutate: ['src/**/*.ts'], shards: 2 },
  { workspace: 'packages/svgr', mutate: ['src/**/*.mjs'], shards: 1 },
]
const line = [{ start: 1, end: 1 }]

test('a pull request gets one job per workspace with changed mutable lines', () => {
  const changed = new Map([
    ['apps/api/src/a.ts', line],
    ['packages/svgr/README.md', line],
  ])

  assert.deepEqual(planJobs({ workspaces, changed, mode: 'lines' }), [
    { workspace: 'apps/api', name: 'apps-api', shard: '1/1' },
  ])
})

test('develop gets every shard of a workspace whose code or tests changed', () => {
  const changed = new Map([
    ['apps/api/test/setup.json', line],
    ['packages/svgr/README.md', line],
  ])

  assert.deepEqual(planJobs({ workspaces, changed, mode: 'workspace' }), [
    { workspace: 'apps/api', name: 'apps-api-1', shard: '1/2' },
    { workspace: 'apps/api', name: 'apps-api-2', shard: '2/2' },
  ])
})

test('a full run plans every workspace without a diff', () => {
  const jobs = planJobs({ workspaces, changed: new Map(), mode: 'all' })

  assert.deepEqual(
    jobs.map(({ name }) => name),
    ['apps-api-1', 'apps-api-2', 'packages-svgr'],
  )
})
