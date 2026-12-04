import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseChangedLines } from './parse-changed-lines.mjs'

const diff = (path, ...hunks) =>
  [`diff --git a/${path} b/${path}`, `--- a/${path}`, `+++ b/${path}`, ...hunks].join('\n')

test('reads the new line range of every hunk', () => {
  const changed = parseChangedLines(
    diff('a.ts', '@@ -1 +1,2 @@', '-x', '+y', '+z', '@@ -9,0 +11 @@ fn()', '+w'),
  )

  const ranges = [
    { start: 1, end: 2 },
    { start: 11, end: 11 },
  ]
  assert.deepEqual(changed, new Map([['a.ts', ranges]]))
})

test('skips files and hunks that only delete lines', () => {
  const changed = parseChangedLines(
    [
      diff('kept.ts', '@@ -4,2 +3,0 @@', '-x', '-y'),
      'diff --git a/gone.ts b/gone.ts\n--- a/gone.ts\n+++ /dev/null\n@@ -1 +0,0 @@\n-x',
    ].join('\n'),
  )

  assert.deepEqual(changed, new Map())
})

test('does not mistake changed content for a file header', () => {
  const changed = parseChangedLines(
    diff('a.ts', '@@ -1 +1 @@', '--- b/fake.ts', '+++ b/fake.ts', '@@ -5,0 +6 @@', '+x'),
  )

  const ranges = [
    { start: 1, end: 1 },
    { start: 6, end: 6 },
  ]
  assert.deepEqual(changed, new Map([['a.ts', ranges]]))
})
