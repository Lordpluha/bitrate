# Recommendations rollout runbook

Turning on the stage-2 co-listening engine ([spec](../specs/recommendations.md),
[ADR-0084](../architecture/0084-co-listening-item-similarity.md)) in production. The code ships
dark: "Made For You" and related artists stay genre-based until the switch below says otherwise.
Similar tracks, radio and the taste picker do not depend on it.

| Switch | Where | Effect |
|---|---|---|
| `RECOMMENDATIONS_ENGINE` | GitHub `production` environment **variable** (`genre` or `co-listening`; unset means `genre`) | Chooses the engine for the signed-in home feed and related artists |

The deploy refuses any other value.

## 1. Before turning it on

On the server, open the database:

```bash
kubectl -n bitrate exec -it postgres-0 -- \
  sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB"'
```

```sql
-- the nightly job (03:00 UTC) has run and found neighbours
SELECT count(*) AS pairs, count(DISTINCT "trackId") AS tracks, max("computedAt") FROM "TrackSimilarity";
-- how much listening it learns from
SELECT count(*) AS plays, count(DISTINCT "userId") AS listeners FROM "PlaybackEvent";
```

An empty `TrackSimilarity` is not a failure. Two tracks need two listeners in common, and without
neighbours the list is built from followed artists, picked genres, friends, new and popular tracks.

## 2. Turn it on

1. Set `RECOMMENDATIONS_ENGINE` to `co-listening` (Settings → Environments → `production` →
   variables).
2. Deploy the current release again. The value is read when the API starts.
3. Sign in and open the home page: tracks in "Made For You" show a reason line.

## 3. Watch

```sql
SELECT "surface",
  count(*) FILTER (WHERE action = 'IMPRESSION') AS shown,
  round(100.0 * count(*) FILTER (WHERE action = 'PLAY')
    / nullif(count(*) FILTER (WHERE action = 'IMPRESSION'), 0), 1) AS play_pct,
  round(100.0 * count(*) FILTER (WHERE action = 'SAVE')
    / nullif(count(*) FILTER (WHERE action = 'IMPRESSION'), 0), 1) AS save_pct,
  count(*) FILTER (WHERE action = 'DISMISS') AS dismissed
FROM "RecommendationEvent"
WHERE "occurredAt" >= now() - interval '7 days'
GROUP BY 1;
```

The API log line `Rebuilt track similarity: … rows in … ms` shows how long the nightly job takes.
It computes in the API's memory; when it slows down or the pod is killed for memory, ADR-0084
names the replacement.

## 4. Turn it off

Set the variable to `genre` (or remove it) and deploy again. No data is lost: listening signals
and similarity keep being collected.
