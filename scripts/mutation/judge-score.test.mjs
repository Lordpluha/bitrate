import assert from 'node:assert/strict'
import { test } from 'node:test'
import { judgeScore } from './judge-score.mjs'

const mutants = (counts) =>
  Object.entries(counts).flatMap(([status, count]) => Array(count).fill({ status }))

test('counts killed and timed out mutants against survived and uncovered ones', () => {
  const verdict = judgeScore(mutants({ Killed: 7, Timeout: 1, Survived: 1, NoCoverage: 1 }))

  assert.deepEqual(verdict, { score: 80, detected: 8, total: 10, outcome: 'passed' })
})

test('fails below 80 percent without rounding up', () => {
  const verdict = judgeScore(mutants({ Killed: 7999, Survived: 2001 }))

  assert.equal(verdict.outcome, 'failed')
})

test('leaves ignored mutants and errors out of the score', () => {
  const verdict = judgeScore(mutants({ Killed: 10, Ignored: 50, CompileError: 5, RuntimeError: 5 }))

  assert.deepEqual(verdict, { score: 100, detected: 10, total: 10, outcome: 'passed' })
})

test('only reports when fewer than ten mutants count', () => {
  assert.equal(judgeScore(mutants({ Survived: 9 })).outcome, 'too-few')
  assert.equal(judgeScore(mutants({ Survived: 10 })).outcome, 'failed')
  assert.deepEqual(judgeScore([]), { score: null, detected: 0, total: 0, outcome: 'too-few' })
})
