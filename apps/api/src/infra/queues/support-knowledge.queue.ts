/**
 * BullMQ queue that rebuilds the support assistant's knowledge index in Qdrant (ADR-0075).
 * The API enqueues one ingest on start and keeps a recurring one; a run whose sources are
 * unchanged and whose index is in place ends after one alias lookup.
 */
export const SUPPORT_KNOWLEDGE_QUEUE = 'support-knowledge'

export const SUPPORT_KNOWLEDGE_JOBS = {
  /** Embed the bundled help articles and swap the index alias to the new collection. */
  INGEST: 'ingest',
} as const

/** The recurring ingest's scheduler, upserted at every start so restarts keep a single one. */
export const SUPPORT_KNOWLEDGE_INGEST_SCHEDULER_ID = 'support-knowledge-ingest'

/**
 * How often the index is checked. Qdrant keeps it on pod-local storage (infra/k8s/base/qdrant.yaml),
 * so a recreated Qdrant pod comes back empty while the API keeps running; the assistant then
 * answers without help articles for at most this long.
 */
export const SUPPORT_KNOWLEDGE_INGEST_EVERY_MS = 15 * 60 * 1000

/**
 * Retries cover a Qdrant or embedding provider that is still starting or briefly down.
 * The index is derived data: a failed run leaves the previous collection serving.
 */
export const SUPPORT_KNOWLEDGE_JOB_OPTIONS = {
  attempts: 5,
  backoff: { type: 'exponential' as const, delay: 30_000 },
  removeOnComplete: { age: 86_400, count: 100 },
  removeOnFail: { age: 604_800, count: 100 },
}
