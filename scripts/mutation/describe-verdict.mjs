const OUTCOMES = {
  passed: 'passed',
  failed: 'below 80%',
  'too-few': 'reported only (fewer than 10 mutants)',
}

/** One readable line for a workspace's `judgeScore` result. */
export const describeVerdict = ({ score, detected, total, outcome }) =>
  `${score === null ? 'no score' : `${score.toFixed(2)}%`}, ${detected}/${total} mutants caught: ${OUTCOMES[outcome]}`
