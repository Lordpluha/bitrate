import { describe, expect, it } from 'vitest'
import {
  aiAllowanceSchema,
  calendarEntrySchema,
  type PromotionPlan,
  type PromotionProfile,
  promotionPlanSchema,
  promotionProfileSchema,
  type StepPosts,
  stepPostsSchema,
} from './promotion.schema'

const uuid = (n: number) => `00000000-0000-7000-8000-00000000000${n}`

const profile: PromotionProfile = {
  goal: 'FOLLOWERS',
  channels: ['TIKTOK'],
  weeklyHours: 3,
  countries: ['UA'],
  audience: null,
  voiceWords: ['warm'],
  voiceExamples: ['hello'],
  voiceForm: 'FEMININE',
  updatedAt: '2026-11-01T10:00:00+02:00',
}

const plan: PromotionPlan = {
  id: uuid(1),
  version: 2,
  status: 'READY',
  failure: null,
  createdAt: '2026-11-01T00:00:00Z',
  releaseDate: '2026-12-01T00:00:00+01:00',
  steps: [
    {
      id: uuid(2),
      position: 0,
      offsetDays: -7,
      dueAt: null,
      phase: 'PRE',
      kind: 'COUNTDOWN',
      channels: ['INSTAGRAM'],
      title: 'Teaser',
      body: 'Soon',
      state: 'EDITED',
      aiGenerated: false,
      regenerating: false,
      regenerationFailure: null,
    },
  ],
}

const posts: StepPosts = {
  stepId: uuid(2),
  status: 'GENERATING',
  failure: null,
  posts: [
    {
      id: uuid(3),
      channel: 'TELEGRAM',
      text: 'Out now',
      hashtags: ['#new'],
      aiGenerated: true,
      revision: 1,
      maxLength: 280,
      translations: [
        {
          id: uuid(4),
          language: 'uk',
          text: 'Вже вийшло',
          state: 'MACHINE',
          aiGenerated: true,
          rating: -1,
        },
        {
          id: uuid(5),
          language: 'pl',
          text: 'Już jest',
          state: 'EDITED',
          aiGenerated: false,
          rating: 1,
        },
      ],
    },
  ],
}

describe('promotion schemas', () => {
  it('keep every profile field and accept offset timestamps', () => {
    expect(promotionProfileSchema.parse(profile)).toEqual(profile)
  })

  it('keep every allowance field', () => {
    const allowance = {
      usedMicroUsd: 1,
      limitMicroUsd: 2,
      resetsAt: '2026-12-01T00:00:00Z',
      enabled: true,
    }
    expect(aiAllowanceSchema.parse(allowance)).toEqual(allowance)
  })

  it('keep a plan with its steps', () => {
    expect(promotionPlanSchema.parse(plan)).toEqual(plan)
  })

  it('accept every plan status, step phase, kind and state', () => {
    for (const status of ['GENERATING', 'READY', 'FAILED'] as const)
      expect(promotionPlanSchema.safeParse({ ...plan, status }).success).toBe(
        true,
      )
    const step = plan.steps[0]
    const variants = [
      { phase: 'LAUNCH', kind: 'POST', state: 'SUGGESTED' },
      { phase: 'POST', kind: 'FOLLOWER_MESSAGE', state: 'APPROVED' },
      { phase: 'PRE', kind: 'ACTION', state: 'REJECTED' },
      { phase: 'PRE', kind: 'ACTION', state: 'DONE' },
    ] as const
    for (const variant of variants) {
      const candidate = { ...plan, steps: [{ ...step, ...variant }] }
      expect(promotionPlanSchema.safeParse(candidate).success).toBe(true)
    }
  })

  it('keep step posts with translations, including both ratings', () => {
    expect(stepPostsSchema.parse(posts)).toEqual(posts)
    expect(stepPostsSchema.parse({ ...posts, status: null }).status).toBeNull()
  })

  it('reject a translation rating other than plus or minus one', () => {
    const [post] = posts.posts
    const [translation] = post.translations
    const candidate = {
      ...posts,
      posts: [{ ...post, translations: [{ ...translation, rating: 0 }] }],
    }
    expect(stepPostsSchema.safeParse(candidate).success).toBe(false)
  })
})

describe('calendarEntrySchema', () => {
  const entry = {
    stepId: uuid(2),
    releaseId: uuid(6),
    releaseTitle: 'Golden Wind',
    cover: null,
    dueAt: '2026-10-05T14:50:31+03:00',
    offsetDays: -7,
    phase: 'PRE',
    kind: 'POST',
    channels: ['INSTAGRAM'],
    title: 'Teaser',
    state: 'APPROVED',
    aiGenerated: true,
  }

  it('keeps the picked step fields and the release fields', () => {
    expect(calendarEntrySchema.parse(entry)).toEqual(entry)
  })

  it('requires a due date', () => {
    expect(
      calendarEntrySchema.safeParse({ ...entry, dueAt: null }).success,
    ).toBe(false)
  })
})
