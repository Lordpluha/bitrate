import { describe, expect, it } from '@jest/globals'
import { buildPostsRequest, type PostsContext } from './build-posts-request'

const context = (overrides: Partial<PostsContext> = {}): PostsContext => ({
  step: {
    offsetDays: -7,
    title: 'Announce',
    body: 'Tell followers.',
    channels: ['TELEGRAM', 'YOUTUBE_SHORTS'],
  },
  release: {
    title: 'Afterglow',
    type: 'SINGLE',
    releaseDate: new Date('2026-09-26T18:00:00Z'),
    isOut: false,
    trackTitles: ['Afterglow', 'Night Drive'],
    genres: ['synth pop'],
    territories: [],
    artistName: 'Demo Artist',
    bio: null,
  },
  profile: {
    goal: 'BUZZ',
    channels: [],
    weeklyHours: 2,
    countries: [],
    audience: 'Night drivers',
    voiceWords: ['calm', 'warm'],
    voiceExamples: ['First post.', 'Second post.'],
  },
  ...overrides,
})

describe('buildPostsRequest', () => {
  it('lists the tracks, the voice words and each example post by its number', () => {
    const lines = buildPostsRequest(context()).prompt.split('\n')
    expect(lines).toContain('Tracks: Afterglow; Night Drive.')
    expect(lines).toContain('Release: "Afterglow" (single), not out yet, comes out Sep 26, 2026.')
    expect(lines).toContain('Genres: synth pop.')
    expect(lines).toContain('Goal: anticipation before the release.')
    expect(lines).toContain('Who listens: Night drivers.')
    expect(lines).toContain('Voice: calm, warm.')
    expect(lines).toContain('Example post 1 by the artist: First post.')
    expect(lines).toContain('Example post 2 by the artist: Second post.')
  })

  it.each([
    [-7, false, 'When this post goes out, the release is not out yet.'],
    [0, false, 'This post goes out on release day.'],
    [3, false, 'When this post goes out, the release is already out.'],
    [0, true, 'When this post goes out, the release is already out.'],
  ])('on day %i with isOut %s says what readers can do', (offsetDays, isOut, line) => {
    const base = context()
    const { prompt } = buildPostsRequest({
      ...base,
      step: { ...base.step, offsetDays },
      release: { ...base.release, isOut },
    })
    expect(prompt.split('\n')).toContain(line)
  })

  it('says when the tracks and the voice are missing and adds no examples', () => {
    const { prompt } = buildPostsRequest(
      context({
        release: { ...context().release, trackTitles: [], genres: [] },
        profile: null,
      }),
    )
    const lines = prompt.split('\n')
    expect(lines).toContain('Tracks: not listed.')
    expect(lines).toContain('Genres: not listed.')
    expect(lines).toContain('Who listens: not described.')
    expect(lines).toContain('Voice: not described.')
    expect(prompt).not.toContain('Goal:')
    expect(prompt).not.toContain('Example post')
  })

  it('describes the Telegram and Shorts formats with their limits', () => {
    const lines = buildPostsRequest(context()).prompt.split('\n')
    expect(lines).toContain('- TELEGRAM: a Telegram channel post, at most 1500 characters.')
    expect(lines).toContain(
      '- YOUTUBE_SHORTS: a 15-second YouTube Shorts hook script, at most 600 characters.',
    )
  })
})
