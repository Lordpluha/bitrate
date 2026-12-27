import { describe, expect, it } from 'vitest'
import { releaseRoadmap } from './roadmap'
import { blocker, echoI18n, roadmapRelease } from './roadmap.fixture'

const audioStep = (release: Parameters<typeof releaseRoadmap>[0]) =>
  releaseRoadmap(release, echoI18n).find((item) => item.key === 'audio')

describe('releaseRoadmap audio step', () => {
  it('asks for the first track while the release has none', () => {
    expect(
      audioStep(roadmapRelease({ drafts: 0, blockers: [blocker.noTracks] })),
    ).toMatchObject({ state: 'current', detail: 'release.roadmap.audioFirst' })
  })

  it('counts the larger of drafts and linked tracks, not their sum', () => {
    expect(audioStep(roadmapRelease({ drafts: 1, tracks: 3 }))).toMatchObject({
      state: 'done',
      detail: 'release.roadmap.audioDone#3',
    })
    expect(audioStep(roadmapRelease({ drafts: 2, tracks: 1 }))?.detail).toBe(
      'release.roadmap.audioDone#2',
    )
  })

  it('counts only tracks without audio, before genres', () => {
    const release = roadmapRelease({
      drafts: 3,
      blockers: [
        blocker.audio,
        blocker.audio,
        blocker.genres,
        blocker.cover,
        blocker.owner,
      ],
    })

    expect(audioStep(release)).toMatchObject({
      state: 'todo',
      detail: 'release.roadmap.audioMissing#2',
    })
  })

  it('keeps audio open when a track lacks audio but every genre is set', () => {
    expect(
      audioStep(roadmapRelease({ drafts: 2, blockers: [blocker.audio] })),
    ).toMatchObject({
      state: 'current',
      detail: 'release.roadmap.audioMissing#1',
    })
  })

  it('counts only tracks without genres once audio is complete', () => {
    const release = roadmapRelease({
      drafts: 3,
      blockers: [blocker.genres, blocker.genres, blocker.owner],
    })

    expect(audioStep(release)).toMatchObject({
      state: 'current',
      detail: 'release.roadmap.genresMissing#2',
    })
  })

  it('keeps audio open when the API reports no tracks yet', () => {
    expect(
      audioStep(roadmapRelease({ drafts: 1, blockers: [blocker.noTracks] })),
    ).toMatchObject({ state: 'current' })
  })
})
