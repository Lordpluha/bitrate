import { describe, expect, it } from '@jest/globals'
import { buildStepRequest, StepOutputSchema, stepText } from './build-step-request'

const release = {
  title: 'Afterglow',
  type: 'SINGLE',
  releaseDate: new Date('2026-09-26T18:00:00Z'),
  isOut: false,
  trackTitles: ['Afterglow'],
  genres: ['indie'],
  territories: ['UA'],
  artistName: 'Demo Artist',
  bio: null,
}
const profile = {
  goal: 'BUZZ' as const,
  channels: ['INSTAGRAM' as const],
  weeklyHours: 3,
  countries: ['UA'],
  audience: null,
  voiceWords: [],
  voiceExamples: [],
}
const step = {
  offsetDays: -7,
  kind: 'POST' as const,
  channels: ['INSTAGRAM' as const, 'TIKTOK' as const],
  title: 'Share a hook',
  body: 'Post the chorus.',
}
const valid = (title: string, body: string) => StepOutputSchema.safeParse({ title, body }).success

describe('StepOutputSchema', () => {
  it('accepts titles of 3 to 120 characters and bodies of 1 to 600', () => {
    expect(valid('abc', 'x')).toBe(true)
    expect(valid('a'.repeat(120), 'x'.repeat(600))).toBe(true)
  })

  it.each([
    ['a title that is too short', 'ab', 'x'],
    ['a title that is too long', 'a'.repeat(121), 'x'],
    ['an empty body', 'abc', ''],
    ['a body that is too long', 'abc', 'x'.repeat(601)],
  ])('rejects %s', (_case, title, body) => {
    expect(valid(title, body)).toBe(false)
  })

  it('rejects output without a title or body', () => {
    expect(StepOutputSchema.safeParse({}).success).toBe(false)
  })
})

describe('stepText', () => {
  it('joins the title and body on separate lines', () => {
    expect(stepText({ title: 'Share a hook', body: 'Post the chorus.' })).toBe(
      'Share a hook\nPost the chorus.',
    )
  })
})

describe('buildStepRequest', () => {
  it('asks to rewrite the step with its day, kind, channels and current text', () => {
    const { prompt } = buildStepRequest(release, profile, step)
    const lines = prompt.split('\n')
    expect(lines).toEqual(
      expect.arrayContaining([
        'Rewrite this step (day -7, POST, channels: INSTAGRAM, TIKTOK):',
        'Title: Share a hook',
        'Text: Post the chorus.',
        'Suggest a different take.',
      ]),
    )
    expect(prompt).toContain('Release: "Afterglow"')
    expect(prompt).not.toContain('already kept')
  })

  it('leaves channels out for a step without any and passes on the artist hint', () => {
    const { prompt } = buildStepRequest(
      release,
      profile,
      { ...step, offsetDays: 0, kind: 'ACTION', channels: [] },
      'Make it shorter',
    )
    expect(prompt.split('\n')).toEqual(
      expect.arrayContaining([
        'Rewrite this step (day 0, ACTION):',
        'The artist asks: Make it shorter',
      ]),
    )
    expect(prompt).not.toContain('Suggest a different take.')
  })

  it('grounds the rewrite in the same facts as the plan', () => {
    const { facts } = buildStepRequest(release, profile, step)
    expect(facts).toEqual(expect.arrayContaining(['Sep 26, 2026', '2026']))
  })
})
