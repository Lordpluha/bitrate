---
'@bitrate/api': patch
---

API and worker log lines now carry `trace_id` and `span_id` of the Sentry trace they were written in, so a line found in Loki can be opened as its trace in Sentry, and all lines of one request or queue job can be found by one id.
