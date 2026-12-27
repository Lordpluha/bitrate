import { getActiveSpan } from '@sentry/nestjs'

/** Trace fields added to a log line; empty when the line is written outside any span. */
export type TraceLogFields = { trace_id?: string; span_id?: string }

/**
 * pino `mixin`: stamps each log line with the trace it was written in.
 *
 * Sentry's Node SDK runs on OpenTelemetry, so every request and queue job already has an active
 * span (sampled or not) — its ids let a line in Loki be matched to the trace in Sentry, and the
 * lines of one request be found together. Outside a span (bootstrap, or Sentry not initialised,
 * as in tests) nothing is added. Snake case follows the OpenTelemetry log data model, which is
 * what Grafana's Loki → trace links look for.
 */
export function traceLogFields(): TraceLogFields {
  const span = getActiveSpan()
  if (!span) return {}
  const { traceId, spanId } = span.spanContext()
  return { trace_id: traceId, span_id: spanId }
}
