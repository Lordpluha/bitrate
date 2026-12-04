import assert from 'node:assert/strict'
import { test } from 'node:test'
import { selectTargets } from './select-targets.mjs'

const mutate = ['src/**/*.ts', '!src/**/*.unit-spec.ts']
const range = [{ start: 3, end: 5 }]

test('turns changed lines of the workspace into Stryker line ranges', () => {
  const changed = new Map([['apps/api/src/a.ts', [...range, { start: 9, end: 9 }]]])

  assert.deepEqual(selectTargets({ changed, workspace: 'apps/api', mutate }), [
    'src/a.ts:3-5',
    'src/a.ts:9-9',
  ])
})

test('ignores other workspaces, excluded files and files outside the mutate globs', () => {
  const changed = new Map([
    ['apps/api-docs/src/a.ts', range],
    ['apps/api/src/a.unit-spec.ts', range],
    ['apps/api/src/view.tsx', range],
  ])

  assert.deepEqual(selectTargets({ changed, workspace: 'apps/api', mutate }), [])
})

test('escapes the brackets of dynamic route files, which Stryker reads as globs', () => {
  const changed = new Map([['apps/web/src/(main)/[id]/load.ts', range]])

  assert.deepEqual(selectTargets({ changed, workspace: 'apps/web', mutate }), [
    'src/(main)/[[]id]/load.ts:3-5',
  ])
})
