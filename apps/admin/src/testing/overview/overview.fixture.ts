import type { Overview } from '@domain/overview'

/** A quiet dashboard: no open reports, no stuck or failed tracks, no recent activity. */
export function overview(overrides: Partial<Overview> = {}): Overview {
  return {
    reports: { open: 0, reviewing: 0 },
    tracks: { processing: 0, ready: 0, failed: 0, stuck: 0, stuckAfterMs: 1_800_000 },
    deactivated: { users: 0, artists: 0 },
    last7Days: { signups: 0, uploads: 0 },
    recentActivity: [],
    ...overrides,
  }
}
