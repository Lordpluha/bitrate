const MIN_SCORE = 80

/** Below this many mutants a single survivor decides the score, so the result is only reported. */
const MIN_MUTANTS = 10

const DETECTED = new Set(['Killed', 'Timeout'])
const UNDETECTED = new Set(['Survived', 'NoCoverage'])

/** Scores mutants the way Stryker does and compares the result with the required minimum. */
export const judgeScore = (mutants) => {
  const detected = mutants.filter(({ status }) => DETECTED.has(status)).length
  const total = detected + mutants.filter(({ status }) => UNDETECTED.has(status)).length
  const score = total === 0 ? null : (detected / total) * 100

  if (total < MIN_MUTANTS) return { score, detected, total, outcome: 'too-few' }
  return { score, detected, total, outcome: score >= MIN_SCORE ? 'passed' : 'failed' }
}
