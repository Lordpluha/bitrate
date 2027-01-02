import type { ReleaseWorkspace } from '@entities/release'

type DatedRelease = Pick<ReleaseWorkspace, 'status' | 'scheduledAt'>

/**
 * Whether the artist must set a date before planning. Music that is out can be planned any day;
 * before that a new plan needs an upcoming date, and an existing plan needs one to show its days.
 */
export function needsReleaseDate(
  { status, scheduledAt }: DatedRelease,
  hasPlan: boolean,
  now: Date,
): boolean {
  if (status === 'RELEASED' || status === 'UNPUBLISHED') return false
  if (!scheduledAt) return true
  return !hasPlan && new Date(scheduledAt) <= now
}

/** The API changes the date only of a draft or an approved release. */
export const canChangeDate = ({ status }: Pick<DatedRelease, 'status'>) =>
  status === 'DRAFT' || status === 'READY'
