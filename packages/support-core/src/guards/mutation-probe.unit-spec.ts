import { expect, it } from 'vitest'
import { mutationProbe } from './mutation-probe.js'

it.each([
  [5, 2, 3],
  [5, 0, 0],
  [5, -2, -10],
  [2, 2, 4],
  [3, 3, 6],
  [-1, 4, 3],
  [0, 4, 0],
  [2, 5, 10],
  [1, 0, 0],
  [-1, -3, -4],
])('probes %i and %i', (a, b, expected) => {
  expect(mutationProbe(a, b)).toBe(expected)
})
