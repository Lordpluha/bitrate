import { jest } from '@jest/globals'
import type { GenerationRequest, GenerationResult } from '../ai/generator'
import type { PostsOutput } from './generation'

const GEN_ARTIST = 'a0000000-0000-7000-8000-000000000001'
export const GEN_STEP = 'd0000000-0000-7000-8000-000000000001'
export const GEN_POST = 'e0000000-0000-7000-8000-000000000001'

type GeneratePosts = (
  request: GenerationRequest<PostsOutput>,
) => Promise<GenerationResult<PostsOutput>>

export const generatorMock = () => ({ generate: jest.fn<GeneratePosts>() })

export interface StepProfile {
  goal: 'STREAMS' | 'FOLLOWERS' | 'BUZZ'
  audience: string | null
  voiceWords: string[]
  voiceExamples: string[]
}

/** The row `findUnique` returns for a POST step, with the parts a test changes. */
export function stepRow(
  overrides: {
    postsStatus?: string
    scheduledAt?: Date | null
    profile?: StepProfile | null
    bio?: string | null
  } = {},
) {
  return {
    postsStatus: overrides.postsStatus ?? 'GENERATING',
    offsetDays: -21,
    title: 'Announce the date',
    body: 'Tell followers.',
    channels: ['INSTAGRAM'],
    plan: {
      release: {
        title: 'Afterglow',
        type: 'SINGLE',
        territories: [],
        publishedAt: null,
        scheduledAt:
          overrides.scheduledAt === undefined
            ? new Date('2026-09-26T18:00:00Z')
            : overrides.scheduledAt,
        trackDrafts: [
          { title: 'Afterglow', genres: [{ genre: { name: 'synth pop' } }] },
          { title: 'Night Drive', genres: [] },
        ],
        owner: {
          id: GEN_ARTIST,
          username: 'demo',
          bio: overrides.bio === undefined ? 'Played 120 shows.' : overrides.bio,
          promotionProfile:
            overrides.profile === undefined
              ? {
                  goal: 'FOLLOWERS',
                  audience: 'Night drivers',
                  voiceWords: ['calm'],
                  voiceExamples: ['Wrote this at 3 a.m.'],
                }
              : overrides.profile,
        },
      },
    },
  }
}
