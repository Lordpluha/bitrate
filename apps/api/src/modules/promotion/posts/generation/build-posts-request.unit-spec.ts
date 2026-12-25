import { describe, expect, it } from '@jest/globals'
import { buildPostsRequest, type PostsContext } from './build-posts-request'

const context = (overrides: Partial<PostsContext> = {}): PostsContext => ({
  step: { title: 'Announce', body: 'Tell followers.', channels: ['TELEGRAM', 'YOUTUBE_SHORTS'] },
  release: {
    title: 'Afterglow',
    scheduledAt: new Date('2026-09-26T18:00:00Z'),
    trackTitles: ['Afterglow', 'Night Drive'],
  },
  artist: { name: 'Demo Artist', bio: null },
  voice: { words: ['calm', 'warm'], examples: ['First post.', 'Second post.'] },
  ...overrides,
})

describe('buildPostsRequest', () => {
  it('lists the tracks, the voice words and each example post by its number', () => {
    const lines = buildPostsRequest(context()).prompt.split('\n')
    expect(lines).toContain('Tracks: Afterglow; Night Drive.')
    expect(lines).toContain('Voice: calm, warm.')
    expect(lines).toContain('Example post 1 by the artist: First post.')
    expect(lines).toContain('Example post 2 by the artist: Second post.')
  })

  it('says when the tracks and the voice are missing and adds no examples', () => {
    const { prompt } = buildPostsRequest(
      context({
        release: { ...context().release, trackTitles: [] },
        voice: { words: [], examples: [] },
      }),
    )
    const lines = prompt.split('\n')
    expect(lines).toContain('Tracks: not listed.')
    expect(lines).toContain('Voice: not described.')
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
