import type { Candidate, RankedCandidate } from './candidate'

export type RankOptions = {
  limit: number
  maxPerArtist: number
  /** Share of `limit` filled with random picks from what ranking left over. */
  explorationShare: number
  /** 0 orders by score alone; higher values prefer an artist or source not shown yet. */
  diversity: number
  /** Returns a number in [0, 1); injected so tests are deterministic. */
  random: () => number
}

/** A candidate's closeness to what is already picked: same artist 1, same source 0.3. */
const redundancy = (c: Candidate, artists: Set<string>, sources: Set<string>) =>
  artists.has(c.artistId) ? 1 : sources.has(c.source) ? 0.3 : 0

/**
 * Orders merged candidates (scores 0..1, best first) into the final list. Most slots go to
 * maximal marginal relevance: score weighed against closeness to the tracks already picked. The
 * rest are exploration picks drawn at random from the remainder and spread evenly through the
 * list. No artist appears more than `maxPerArtist` times.
 */
export function rankCandidates(candidates: readonly Candidate[], options: RankOptions) {
  const exploreSlots = Math.floor(options.limit * options.explorationShare)
  const perArtist = new Map<string, number>()
  const artists = new Set<string>()
  const sources = new Set<string>()
  const pool = [...candidates]
  const fits = (c: Candidate) => (perArtist.get(c.artistId) ?? 0) < options.maxPerArtist
  const take = (index: number) => {
    const [c] = pool.splice(index, 1) as [Candidate]
    perArtist.set(c.artistId, (perArtist.get(c.artistId) ?? 0) + 1)
    artists.add(c.artistId)
    sources.add(c.source)
    return c
  }

  const main: RankedCandidate[] = []
  while (main.length < options.limit - exploreSlots) {
    let best = -1
    let bestValue = Number.NEGATIVE_INFINITY
    pool.forEach((c, index) => {
      if (!fits(c)) return
      const value =
        (1 - options.diversity) * c.score - options.diversity * redundancy(c, artists, sources)
      if (value > bestValue) [best, bestValue] = [index, value]
    })
    if (best < 0) break
    main.push({ ...take(best), exploration: false })
  }

  const explore: RankedCandidate[] = []
  while (explore.length < exploreSlots) {
    const open = pool.flatMap((c, index) => (fits(c) ? [index] : []))
    if (open.length === 0) break
    const index = open[Math.floor(options.random() * open.length)] as number
    explore.push({ ...take(index), exploration: true })
  }

  const ranked = [...main]
  explore.forEach((pick, i) => {
    ranked.splice(Math.round(((i + 1) * main.length) / (explore.length + 1)) + i, 0, pick)
  })
  return ranked
}
