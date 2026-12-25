import { clientFetchClient } from '@shared/api/fetchClient'
import { vi } from 'vitest'
import type {
  PromotionPost,
  PromotionTranslation,
  StepPosts,
} from '../model/promotion.schema'
import { stepId } from './plan.fixture'

export const postId = '019a0000-0000-7000-8000-000000000601'
export const translationId = '019a0000-0000-7000-8000-000000000602'

export const promotionTranslation = (
  overrides: Partial<PromotionTranslation> = {},
): PromotionTranslation => ({
  id: translationId,
  language: 'uk',
  text: 'Скоро',
  state: 'MACHINE',
  aiGenerated: true,
  rating: null,
  ...overrides,
})

export const promotionPost = (
  overrides: Partial<PromotionPost> = {},
): PromotionPost => ({
  id: postId,
  channel: 'INSTAGRAM',
  text: 'Coming soon',
  hashtags: ['#newmusic'],
  aiGenerated: true,
  revision: 1,
  maxLength: 2200,
  translations: [promotionTranslation()],
  ...overrides,
})

export const stepPosts = (overrides: Partial<StepPosts> = {}): StepPosts => ({
  stepId,
  status: 'READY',
  failure: null,
  posts: [promotionPost()],
  ...overrides,
})

type WriteMethod = 'POST' | 'PATCH' | 'PUT'

/** Resolves one write method of the client with the given status and body. */
export function respondWrite(
  method: WriteMethod,
  status: number,
  data: unknown,
) {
  return vi.spyOn(clientFetchClient, method).mockResolvedValue({
    data,
    error: undefined,
    response: new Response(null, { status }),
  } as never)
}
