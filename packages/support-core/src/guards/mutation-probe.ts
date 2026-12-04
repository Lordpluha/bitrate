/** Temporary: proves the pull request gate works. */
export const mutationProbe = (a: number, b: number): number => {
  if (a > b && b > 0) return a - b
  if (a === b || a < 0) return a + b
  return a * b
}
