import type { I18n } from '@shared/i18n'
import { describe, expect, it } from 'vitest'
import { type CurrentReleaseData, nextStep } from './nextStep'

/** Echoes the key so a test sees exactly which copy was chosen. */
const i18n: Pick<I18n, 't' | 'tp'> = {
  t: (key) => key,
  tp: ({ count, key }) => `${key}#${count}`,
}

const release = (
  status: CurrentReleaseData['status'],
  blockerCount = 0,
): CurrentReleaseData => ({
  id: '019a0000-0000-7000-8000-000000000401',
  title: 'Night Drive',
  type: 'SINGLE',
  status,
  cover: null,
  scheduledAt: null,
  updatedAt: '2026-11-04T12:00:00.000Z',
  blockerCount,
  leadTrack: null,
})

describe('nextStep', () => {
  it('asks to keep preparing a draft that still has blockers', () => {
    expect(nextStep(release('DRAFT', 2), i18n)).toEqual({
      title: 'dashboard.next.prepare',
      detail: 'dashboard.next.stepsLeft#2',
      label: 'dashboard.next.continue',
    })
  })

  it('treats a single blocker as still preparing', () => {
    expect(nextStep(release('DRAFT', 1), i18n)?.title).toBe(
      'dashboard.next.prepare',
    )
  })

  it('offers to submit a draft with no blockers left', () => {
    expect(nextStep(release('DRAFT', 0), i18n)).toEqual({
      title: 'workspace.next.submit',
      detail: 'dashboard.next.ready',
      label: 'dashboard.next.review',
    })
  })

  it('shows the review of a submitted release', () => {
    expect(nextStep(release('SUBMITTED'), i18n)).toEqual({
      title: 'dashboard.next.waiting',
      detail: 'dashboard.next.waitingDescription',
      label: 'workspace.next.viewReview',
    })
  })

  it('opens the feedback of a rejected release', () => {
    expect(nextStep(release('REJECTED'), i18n)).toEqual({
      title: 'workspace.next.rejected',
      detail: 'workspace.next.rejectedDescription',
      label: 'workspace.next.openFeedback',
    })
  })

  it.each([
    ['READY', 'workspace.next.ready', 'workspace.next.readyDescription'],
    [
      'SCHEDULED',
      'workspace.next.scheduled',
      'workspace.next.scheduledDescription',
    ],
    [
      'PUBLISHING',
      'workspace.next.publishing',
      'workspace.next.publishingDescription',
    ],
    [
      'PUBLISH_FAILED',
      'workspace.next.failed',
      'workspace.next.failedDescription',
    ],
    [
      'RELEASED',
      'workspace.next.released',
      'workspace.next.releasedDescription',
    ],
    [
      'UNPUBLISHED',
      'workspace.next.unpublished',
      'workspace.next.unpublishedDescription',
    ],
  ] as const)('opens a %s release', (status, title, detail) => {
    expect(nextStep(release(status), i18n)).toEqual({
      title,
      detail,
      label: 'music.create.open',
    })
  })
})
