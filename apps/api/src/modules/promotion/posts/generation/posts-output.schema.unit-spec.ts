import { describe, expect, it } from '@jest/globals'
import { PROMOTION_VALIDATION } from '../../promotion.errors'
import { PostsOutputSchema } from './posts-output.schema'

type Channel = 'INSTAGRAM' | 'TIKTOK' | 'TELEGRAM' | 'YOUTUBE_SHORTS'

const post = (channel: Channel, text = 'Afterglow arrives.', hashtags = ['#afterglow']) => ({
  channel,
  text,
  hashtags,
})
const accepts = (posts: readonly object[]) => PostsOutputSchema.safeParse({ posts }).success

describe('PostsOutputSchema limits', () => {
  it.each([
    ['INSTAGRAM', 2_200],
    ['TIKTOK', 600],
    ['TELEGRAM', 1_500],
    ['YOUTUBE_SHORTS', 600],
  ] as const)(
    'accepts a %s draft of exactly %i characters and rejects a longer one',
    (channel, max) => {
      expect(accepts([post(channel, 'x'.repeat(max))])).toBe(true)
      expect(accepts([post(channel, 'x'.repeat(max + 1))])).toBe(false)
    },
  )

  it('reports a draft over its limit as too long', () => {
    const result = PostsOutputSchema.safeParse({ posts: [post('TIKTOK', 'x'.repeat(601))] })
    expect(result.success).toBe(false)
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      PROMOTION_VALIDATION.POST_TOO_LONG,
    ])
  })

  it('needs at least one draft and at most one per channel count', () => {
    expect(accepts([])).toBe(false)
    const four = [post('INSTAGRAM'), post('TIKTOK'), post('TELEGRAM'), post('YOUTUBE_SHORTS')]
    expect(accepts(four)).toBe(true)
    expect(accepts([...four, post('INSTAGRAM')])).toBe(false)
  })
})

describe('PostsOutputSchema hashtags', () => {
  it.each([['#afterglow'], ['#mix2026'], ['#late_night'], ['#ночь']])('accepts %s', (tag) => {
    expect(accepts([post('INSTAGRAM', 'Hi', [tag])])).toBe(true)
  })

  it.each([['x#afterglow'], ['#afterglow!'], ['#'], ['afterglow']])('rejects %s', (tag) => {
    expect(accepts([post('INSTAGRAM', 'Hi', [tag])])).toBe(false)
  })
})
