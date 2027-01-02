import { describe, expect, it } from '@jest/globals'
import { buildPlanRequest } from './build-plan-request'

const release = {
  title: 'Afterglow',
  type: 'SINGLE',
  releaseDate: new Date('2026-09-26T18:00:00Z'),
  isOut: false,
  trackTitles: ['Afterglow'],
  genres: ['indie'],
  territories: ['UA', 'PL'],
  artistName: 'Demo Artist',
  bio: 'Played 120 shows.',
}
const profile = {
  goal: 'BUZZ' as const,
  channels: ['INSTAGRAM' as const, 'TELEGRAM' as const],
  weeklyHours: 3,
  countries: ['UA'],
  audience: 'late-night listeners',
  voiceWords: ['calm', 'direct'],
  voiceExamples: ['Wrote this at 3 a.m.'],
}

describe('buildPlanRequest', () => {
  it('gives the allowed days to the model but not as facts it may quote', () => {
    const { prompt, facts } = buildPlanRequest(release, profile, [], { from: 200, to: 228 })
    expect(prompt).toContain('Allowed offsetDays: from 200 to 228.')
    expect(facts.join('\n')).not.toContain('228')
  })

  it('tells the model when the music is already out', () => {
    const { prompt } = buildPlanRequest({ ...release, isOut: true }, profile, [])
    expect(prompt).toContain('already out since Sep 26, 2026.')
    expect(prompt).toContain('Goal: new attention for music that is already out.')
  })

  it('puts the release, the profile and the kept steps into the prompt', () => {
    const { prompt } = buildPlanRequest(release, profile, [
      { offsetDays: -21, kind: 'POST', title: 'Announce the date' },
    ])
    expect(prompt).toContain('"Afterglow" (single), not out yet, comes out Sep 26, 2026')
    expect(prompt).toContain('Channels the artist uses: INSTAGRAM, TELEGRAM')
    expect(prompt).toContain('Main audience: UA · late-night listeners')
    expect(prompt).toContain('- day -21, POST: Announce the date')
  })

  it('makes the prompt, the bio and every spelling of the date grounding facts', () => {
    const { facts } = buildPlanRequest(release, profile, [])
    expect(facts).toEqual(
      expect.arrayContaining([
        'Artist bio: Played 120 shows.',
        '2026-09-26',
        'Sep 26, 2026',
        'September 26',
        '26 September 2026',
        '2026',
      ]),
    )
  })

  it.each([
    ['STREAMS' as const, 'Goal: more plays on Bitrate.'],
    ['FOLLOWERS' as const, 'Goal: new followers on Bitrate.'],
    ['BUZZ' as const, 'Goal: anticipation before the release.'],
  ])('states the %s goal in words', (goal, line) => {
    expect(buildPlanRequest(release, { ...profile, goal }, []).prompt).toContain(line)
  })

  it('lists the tracks, genres, territories, voice and numbered example posts', () => {
    const { prompt } = buildPlanRequest(
      { ...release, trackTitles: ['Afterglow', 'Dusk'] },
      { ...profile, voiceExamples: ['First one', 'Second one'] },
      [],
    )
    const lines = prompt.split('\n')
    expect(lines).toEqual(
      expect.arrayContaining([
        'Tracks: Afterglow; Dusk.',
        'Genres: indie.',
        'Territories: UA, PL.',
        'Voice: calm, direct.',
        'Example post 1 by the artist: First one',
        'Example post 2 by the artist: Second one',
      ]),
    )
    expect(prompt).not.toContain('already kept')
  })

  it('falls back to neutral wording when the release and profile leave fields empty', () => {
    const { prompt } = buildPlanRequest(
      { ...release, trackTitles: [], genres: [], territories: [], bio: null },
      { ...profile, countries: [], audience: null, voiceWords: [], voiceExamples: [] },
      [],
    )
    expect(prompt.split('\n')).toEqual(
      expect.arrayContaining([
        'Artist bio: none.',
        'Tracks: not listed.',
        'Genres: not listed.',
        'Territories: worldwide.',
        'Main audience: not described.',
        'Voice: not described.',
      ]),
    )
    expect(prompt).not.toContain('Example post')
  })
})
