import { describe, expect, it } from 'vitest'
import { releaseRoadmap } from './roadmap'
import { blocker, echoI18n, roadmapRelease } from './roadmap.fixture'
import type { ReleaseWorkspace } from './workspace.schema'

type Status = ReleaseWorkspace['status']

const roadmap = (status: Status) =>
  releaseRoadmap(
    roadmapRelease({ status, blockers: [blocker.cover, blocker.roles] }),
    echoI18n,
  )
const tail = (status: Status) =>
  Object.fromEntries(
    roadmap(status)
      .slice(-3)
      .map((item) => [item.key, [item.state, item.detail]]),
  )

describe('releaseRoadmap after submission', () => {
  it('treats every preparation step as done once submitted', () => {
    const steps = roadmap('SUBMITTED')

    expect(steps.slice(0, 6).map((item) => item.state)).toEqual(
      Array(6).fill('done'),
    )
    expect(tail('SUBMITTED')).toEqual({
      submit: ['done', 'release.roadmap.submitted'],
      review: ['current', 'release.roadmap.waiting'],
      delivery: ['later', 'release.roadmap.deliverySoon'],
    })
  })

  it('keeps review current while changes are requested', () => {
    expect(tail('REJECTED')).toEqual({
      submit: ['done', 'release.roadmap.submitted'],
      review: ['current', 'release.roadmap.changesRequested'],
      delivery: ['later', 'release.roadmap.deliverySoon'],
    })
  })

  it('completes review once approved but waits on delivery', () => {
    expect(tail('READY')).toEqual({
      submit: ['done', 'release.roadmap.submitted'],
      review: ['done', 'release.roadmap.approved'],
      delivery: ['later', 'release.roadmap.deliverySoon'],
    })
  })

  it('completes every step once released', () => {
    expect(tail('RELEASED')).toEqual({
      submit: ['done', 'release.roadmap.submitted'],
      review: ['done', 'release.roadmap.approved'],
      delivery: ['done', 'release.roadmap.released'],
    })
  })
})
