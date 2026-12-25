import { jest } from '@jest/globals'
import type { Job } from 'bullmq'
import type { GeneratePlanService, RegenerateStepService } from './plans'
import type { GeneratePostsService, RunTranslationService } from './posts'
import { PromotionConsumer } from './promotion.consumer'

export const IDS = {
  plan: '0199d0c1-6c2a-7b3e-9a4f-1c2d3e4f5a61',
  step: '0199d0c1-6c2a-7b3e-9a4f-1c2d3e4f5a62',
  translation: '0199d0c1-6c2a-7b3e-9a4f-1c2d3e4f5a63',
}

/** The services a promotion job can fill or settle as failed. */
export interface PromotionConsumerDeps {
  plans: jest.Mocked<GeneratePlanService>
  posts: jest.Mocked<GeneratePostsService>
  translations: jest.Mocked<RunTranslationService>
  steps: jest.Mocked<RegenerateStepService>
}

export const makeConsumer = () => {
  const deps: PromotionConsumerDeps = {
    plans: {
      generate: jest.fn(async () => undefined),
      fail: jest.fn(async () => undefined),
    } as unknown as jest.Mocked<GeneratePlanService>,
    posts: {
      generate: jest.fn(async () => undefined),
      fail: jest.fn(async () => undefined),
    } as unknown as jest.Mocked<GeneratePostsService>,
    translations: {
      run: jest.fn(async () => undefined),
      fail: jest.fn(async () => undefined),
    } as unknown as jest.Mocked<RunTranslationService>,
    steps: {
      regenerate: jest.fn(async () => undefined),
      fail: jest.fn(async () => undefined),
    } as unknown as jest.Mocked<RegenerateStepService>,
  }
  const consumer = new PromotionConsumer(deps.plans, deps.posts, deps.translations, deps.steps)
  return { consumer, ...deps }
}

/** Fields of a BullMQ job the consumer reads. */
export interface JobShape {
  name: string
  data: unknown
  attemptsMade?: number
  attempts?: number
}

export const job = ({ name, data, attemptsMade = 0, attempts }: JobShape) =>
  ({ id: 'job-1', name, data, attemptsMade, opts: { attempts } }) as unknown as Job
