/** A page size inside 1..max; a missing or invalid value gives the default. */
export const clampLimit = (value: number | undefined, fallback: number, max: number) =>
  value === undefined || !Number.isFinite(value)
    ? fallback
    : Math.min(Math.max(Math.trunc(value), 1), max)
