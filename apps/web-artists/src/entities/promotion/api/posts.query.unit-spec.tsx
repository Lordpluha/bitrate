import { clientFetchClient } from '@shared/api/fetchClient'
import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StepPosts } from '../model/promotion.schema'
import { PLAN_POLL_MS } from './plan'
import {
  promotionArtistId,
  promotionReleaseId,
  renderPromotionHook,
  respondPromotion,
  stepId,
} from './plan.fixture'
import { useStepPosts } from './posts'
import { promotionPost, promotionTranslation, stepPosts } from './posts.fixture'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })

const ref = {
  artistId: promotionArtistId,
  releaseId: promotionReleaseId,
  stepId,
}

/** Loads the drafts, then lets one poll interval pass; answers the number of reads. */
async function readsAfterOneInterval(posts: StepPosts) {
  respondPromotion('GET', 200, posts)
  const { result } = renderPromotionHook(() => useStepPosts(ref))
  await advance(10)
  expect(result.current.isSuccess).toBe(true)
  await advance(PLAN_POLL_MS)
  return vi.mocked(clientFetchClient.GET).mock.calls.length
}

const translating = promotionTranslation({ state: 'TRANSLATING' })
const settled = promotionTranslation({ state: 'MACHINE' })

describe('useStepPosts', () => {
  it('loads the step drafts with the abort signal and caches them per step', async () => {
    const posts = stepPosts()
    respondPromotion('GET', 200, posts)
    const { result, queryClient } = renderPromotionHook(() => useStepPosts(ref))
    await advance(10)

    expect(result.current.data).toEqual(posts)
    expect(clientFetchClient.GET).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{releaseId}/promotion/steps/{stepId}/posts',
      {
        params: { path: { releaseId: promotionReleaseId, stepId } },
        signal: expect.any(AbortSignal),
      },
    )
    expect(
      queryClient.getQueryData([
        'releases',
        promotionArtistId,
        'promotion',
        'posts',
        stepId,
      ]),
    ).toEqual(posts)
  })

  it('reports malformed drafts with the load key', async () => {
    respondPromotion('GET', 200, { stepId })
    const { result } = renderPromotionHook(() => useStepPosts(ref))
    await advance(10)

    expect(result.current.error?.message).toBe('promotion.error.loadPosts')
  })
})

describe('useStepPosts polling', () => {
  it('re-reads drafts that are still generating', async () => {
    const posts = stepPosts({ status: 'GENERATING', posts: [] })
    expect(await readsAfterOneInterval(posts)).toBe(2)
  })

  it('re-reads ready drafts while one translation is still being written', async () => {
    const posts = stepPosts({
      posts: [
        promotionPost({ translations: [settled] }),
        promotionPost({ translations: [settled, translating] }),
      ],
    })
    expect(await readsAfterOneInterval(posts)).toBe(2)
  })

  it('stops reading settled drafts', async () => {
    const posts = stepPosts({
      posts: [promotionPost({ translations: [settled] })],
    })
    expect(await readsAfterOneInterval(posts)).toBe(1)
  })

  it('stops reading drafts that are not started yet', async () => {
    const posts = stepPosts({ status: null, posts: [] })
    expect(await readsAfterOneInterval(posts)).toBe(1)
  })
})
