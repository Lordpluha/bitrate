/**
 * A play order over `length` tracks that starts with `first` and visits every other index once
 * in random order (Fisher–Yates). `random` is injectable so the order is testable.
 */
export const shuffleOrder = (
  length: number,
  first: number,
  random: () => number = Math.random,
): number[] => {
  const rest = Array.from({ length }, (_, index) => index).filter((index) => index !== first)
  for (let i = rest.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    const swap = rest[i] as number
    rest[i] = rest[j] as number
    rest[j] = swap
  }
  return length > 0 ? [first, ...rest] : []
}

/** The identity order, used when shuffle is off. */
export const linearOrder = (length: number): number[] => Array.from({ length }, (_, index) => index)
