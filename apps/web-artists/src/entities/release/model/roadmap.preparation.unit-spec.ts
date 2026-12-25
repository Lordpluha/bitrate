import { formatDateTimeUtc } from '@shared/lib/date'
import { describe, expect, it } from 'vitest'
import { releaseRoadmap } from './roadmap'
import { blocker, echoI18n, roadmapRelease } from './roadmap.fixture'

type Release = Parameters<typeof releaseRoadmap>[0]

const roadmap = (release: Release) => releaseRoadmap(release, echoI18n)
const step = (release: Release, key: string) =>
  roadmap(release).find((item) => item.key === key)
const states = (release: Release) =>
  Object.fromEntries(roadmap(release).map((item) => [item.key, item.state]))

describe('releaseRoadmap preparation', () => {
  it('lists every step in order and points a ready draft at submission', () => {
    const steps = roadmap(roadmapRelease())

    expect(steps.map((item) => [item.key, item.label])).toEqual([
      ['details', 'release.roadmap.details'],
      ['timing', 'release.roadmap.timing'],
      ['artwork', 'release.roadmap.artwork'],
      ['audio', 'release.roadmap.audio'],
      ['credits', 'release.roadmap.credits'],
      ['rights', 'release.roadmap.rights'],
      ['submit', 'release.roadmap.submit'],
      ['review', 'release.roadmap.review'],
      ['delivery', 'release.roadmap.delivery'],
    ])
    expect(steps.map((item) => item.state)).toEqual([
      'done',
      'done',
      'done',
      'done',
      'done',
      'done',
      'current',
      'todo',
      'later',
    ])
    expect(steps.map((item) => item.detail)).toEqual([
      'release.roadmap.detailsDone',
      'release.roadmap.rightAway',
      'release.roadmap.artworkDone',
      'release.roadmap.audioDone#1',
      'release.roadmap.creditsDone',
      'release.roadmap.rightsDone',
      'release.roadmap.submitTodo',
      'release.roadmap.afterSubmission',
      'release.roadmap.deliverySoon',
    ])
    expect(steps.map((item) => item.anchor)).toEqual([
      undefined,
      undefined,
      'release-preparation-heading',
      'release-tracks-heading',
      'release-credits-heading',
      'release-rights-heading',
      'release-readiness-heading',
      undefined,
      undefined,
    ])
  })

  it('marks the first unfinished step current and the rest to do', () => {
    const release = roadmapRelease({
      blockers: [blocker.cover, blocker.owner],
      cover: null,
    })

    expect(states(release)).toMatchObject({
      artwork: 'current',
      audio: 'done',
      credits: 'done',
      rights: 'todo',
      submit: 'todo',
    })
    expect(step(release, 'artwork')?.detail).toBe('release.roadmap.artworkTodo')
    expect(step(release, 'rights')?.detail).toBe('release.roadmap.rightsTodo')
    expect(step(release, 'submit')?.detail).toBe(
      'release.roadmap.blockersLeft#2',
    )
  })

  it('shows the premiere date when the release is scheduled', () => {
    const scheduledAt = '2027-01-15T18:30:00.000Z'
    const detail = step(roadmapRelease({ scheduledAt }), 'timing')?.detail

    expect(detail).toBe(
      `release.roadmap.premiere ${JSON.stringify({
        date: formatDateTimeUtc(scheduledAt, 'en'),
      })}`,
    )
  })

  it.each([
    ['roles', blocker.roles],
    ['splits', blocker.splits],
  ] as const)('keeps credits open while %s are missing', (_, missing) => {
    const release = roadmapRelease({ blockers: [missing] })

    expect(step(release, 'credits')).toMatchObject({
      state: 'current',
      detail: 'release.roadmap.creditsTodo',
    })
    expect(states(release)).toMatchObject({ rights: 'done', submit: 'todo' })
  })
})
