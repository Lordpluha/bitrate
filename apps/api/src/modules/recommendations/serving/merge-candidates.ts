import type { Candidate } from './candidate'
import { SOURCE_WEIGHTS } from './serving-params'

/**
 * Puts every source on one scale and merges a track proposed by several sources into one
 * candidate. Each source's scores are divided by its best score, weighted by
 * {@link SOURCE_WEIGHTS} and summed per track; the strongest contribution names the source and
 * the reason. The result is sorted best first, with scores scaled to 0..1.
 */
export function mergeCandidates(candidates: readonly Candidate[]): Candidate[] {
  const best = new Map<string, number>()
  for (const c of candidates) best.set(c.source, Math.max(best.get(c.source) ?? 0, c.score))

  const merged = new Map<string, { candidate: Candidate; strongest: number; total: number }>()
  for (const c of candidates) {
    const top = best.get(c.source) ?? 0
    const weighted = top > 0 ? (Math.max(c.score, 0) / top) * SOURCE_WEIGHTS[c.source] : 0
    const entry = merged.get(c.trackId)
    if (!entry) {
      merged.set(c.trackId, { candidate: c, strongest: weighted, total: weighted })
      continue
    }
    entry.total += weighted
    if (weighted > entry.strongest) {
      entry.candidate = c
      entry.strongest = weighted
    }
  }

  const all = [...merged.values()]
  const max = Math.max(0, ...all.map(({ total }) => total))
  return all
    .map(({ candidate, total }) => ({ ...candidate, score: max > 0 ? total / max : 0 }))
    .sort((a, b) => b.score - a.score || a.trackId.localeCompare(b.trackId))
}
