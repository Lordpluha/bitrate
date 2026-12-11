import type { ModerationReport } from '@domain/moderation'

/** An open copyright report against a track, nobody has looked at it yet. */
export function moderationReport(overrides: Partial<ModerationReport> = {}): ModerationReport {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    reporterId: '3f2504e0-4f89-41d3-9a0c-0305e82c3302',
    entityType: 'Track',
    entityId: '3f2504e0-4f89-41d3-9a0c-0305e82c3303',
    reason: 'Copyright',
    details: null,
    status: 'OPEN',
    resolvedAt: null,
    createdAt: new Date('2026-09-14T12:00:00.000Z'),
    ...overrides,
  }
}
