import type { ReleaseWorkspace } from '@entities/release'
import {
  blocker,
  echoI18n,
  roadmapRelease,
} from '@entities/release/model/roadmap.fixture'
import { CircleAlert, CircleCheck, Clock, PencilLine } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { nextAction, statusIcons } from './nextAction'

type Status = ReleaseWorkspace['status']

const next = (status: Status, blockers = 0) =>
  nextAction(
    roadmapRelease({
      status,
      blockers: Array.from({ length: blockers }, () => blocker.cover),
    }),
    echoI18n.t,
    echoI18n.tp,
  )

describe('statusIcons', () => {
  it.each([
    ['DRAFT', PencilLine],
    ['SUBMITTED', Clock],
    ['REJECTED', CircleAlert],
    ['READY', CircleCheck],
    ['SCHEDULED', Clock],
    ['PUBLISHING', Clock],
    ['PUBLISH_FAILED', CircleAlert],
    ['RELEASED', CircleCheck],
    ['UNPUBLISHED', CircleAlert],
  ] as const)('shows the %s status with its icon', (status, icon) => {
    expect(statusIcons[status]).toBe(icon)
  })
})

describe('nextAction for a draft', () => {
  it('sends a draft with one blocker to the checklist', () => {
    expect(next('DRAFT', 1)).toEqual({
      title: 'workspace.next.prepare',
      description: 'workspace.next.itemsLeft#1',
      label: 'common.continue',
      stage: 'draft',
      hash: 'release-checklist-heading',
    })
  })

  it('counts every blocker left', () => {
    expect(next('DRAFT', 3).description).toBe('workspace.next.itemsLeft#3')
  })

  it('offers to submit a draft with no blockers', () => {
    expect(next('DRAFT')).toEqual({
      title: 'workspace.next.submit',
      description: 'workspace.next.submitDescription',
      label: 'workspace.next.submitLabel',
      stage: 'draft',
      hash: 'release-submit-heading',
      dialog: { kind: 'submit' },
    })
  })
})

describe('nextAction under review', () => {
  it('waits on a submitted release', () => {
    expect(next('SUBMITTED')).toEqual({
      title: 'workspace.review.waiting',
      description: 'workspace.next.waitingDescription',
      label: 'workspace.next.viewReview',
      stage: 'review',
    })
  })

  it('opens the feedback of a rejected release', () => {
    expect(next('REJECTED')).toEqual({
      title: 'workspace.next.rejected',
      description: 'workspace.next.rejectedDescription',
      label: 'workspace.next.openFeedback',
      stage: 'review',
    })
  })
})

describe('nextAction after approval', () => {
  it.each<[Status, string]>([
    ['READY', 'ready'],
    ['SCHEDULED', 'scheduled'],
    ['PUBLISHING', 'publishing'],
    ['PUBLISH_FAILED', 'failed'],
    ['RELEASED', 'released'],
    ['UNPUBLISHED', 'unpublished'],
  ])('sends a %s release to launch', (status, step) => {
    expect(next(status, 2)).toEqual({
      title: `workspace.next.${step}`,
      description: `workspace.next.${step}Description`,
      label: 'workspace.next.openLaunch',
      stage: 'launch',
    })
  })
})
