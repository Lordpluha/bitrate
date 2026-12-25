# ADR-0084: Stage-2 recommendations use item-to-item co-listening similarity computed in the API

Status: Accepted

Date: 2026-12-06

Specification: [Recommendation system](../specs/recommendations.md), stage 2. Builds on
[ADR-0080](./0080-pgvector-in-postgres.md).

## Context

Stage 1 collects playback events, "Not interested" and taste exclusions. Recommendations still
come from genre overlap and popularity. Stage 2 has to make them personal while listening data
is small. That rules out an approach that needs a large user base to train, and it does not
justify running a new service before the `apps/ml` worker of stages 3 and 5 exists.

The same signal must also give "similar tracks", radio, autoplay continuation and related
artists, and every recommended item must be able to say why it was picked.

## Decision

- **Similarity is item-to-item, from co-listening.** A listener's affinity for a track sums the
  taste weights of their plays: plays past 30 s or to the end count for it, earlier skips count
  against it, and excluded plays do not count. It is damped with `ln(1 + sum)`, and each
  listener contributes their 100 strongest tracks. Two tracks are scored by the cosine of their
  affinity vectors times `n / (n + 5)` for `n` shared listeners, from 2 shared listeners on.
- **It is computed nightly in the API process.** A BullMQ job at 03:00 UTC reads affinities
  with one SQL query, computes the pairs in memory and replaces the `TrackSimilarity` table in
  one transaction, keeping each track's 50 closest neighbours in both directions. Readers see
  either the old table or the new one, never a half-written one.
- **Artist similarity is derived on read** from the neighbours of the artist's tracks. It is not
  stored.
- **Serving combines sources with fixed weights.** Similar tracks, followed artists, genres
  picked in the taste picker, friends' listening, fresh and popular tracks. Each source is scaled
  to its own best score, then merged. The list is ranked with maximal marginal relevance, at most
  2 tracks per artist, and about 15 % random exploration. Every item carries a reason. Weights
  are code constants until the admin tuning tile of stage 6.
- **The new engine ships behind `RECOMMENDATIONS_ENGINE`** (`genre` by default,
  `co-listening`), so production can switch back with a configuration change and a restart.

## Consequences

- No new service, image or storage: one table, one job, plain SQL. A cold start is covered by
  the taste picker plus the popular and fresh sources, so a list is never empty.
- The in-memory pair computation grows with the square of the tracks per listener (capped at
  100) and linearly with listeners. That fits the current volume. When the nightly job takes too
  long or too much memory, the matrix factorisation of stage 5 in `apps/ml` replaces it, and the
  serving layer only swaps its "similar" source.
- A brand-new track has no neighbours until listeners share it. Audio features (stage 3) close
  that gap.
- Similarity changes once a day. Taste picker changes and "Not interested" take effect at once,
  because they act in serving, not in the table.

## Alternatives considered

- **Matrix factorisation now** (implicit ALS). Better at scale, but it needs the Python worker
  and enough data to train well. Deferred to stage 5 as planned in the specification.
- **pgvector nearest neighbours over co-listening vectors.** Gives the same neighbours at a higher
  cost: vectors as wide as the user base, and an HNSW index rebuilt nightly. Storing the top 50
  neighbours is simpler for a lookup by track.
- **Computing similarity on read.** Too slow for the feed, and it repeats the same work on every
  request.
- **A separate recommendation service.** Adds deployment and an operational surface before the
  data justifies it.
