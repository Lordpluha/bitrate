import { clientFetchClient } from '@shared/api/fetchClient'
import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PLAN_POLL_MS, usePromotionPlan } from './plan'
import {
  promotionArtistId,
  promotionPlan,
  promotionReleaseId,
  promotionStep,
  renderPromotionHook,
  respondPromotion,
} from './plan.fixture'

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

/** Loads the plan, then lets one poll interval pass; answers the number of reads. */
async function readsAfterOneInterval() {
  const { result } = renderPromotionHook(() =>
    usePromotionPlan(promotionArtistId, promotionReleaseId),
  )
  await advance(10)
  expect(result.current.isSuccess).toBe(true)
  await advance(PLAN_POLL_MS)
  return vi.mocked(clientFetchClient.GET).mock.calls.length
}

describe('usePromotionPlan polling', () => {
  it('re-reads a plan that is still generating', async () => {
    respondPromotion('GET', 200, promotionPlan({ status: 'GENERATING' }))
    expect(await readsAfterOneInterval()).toBe(2)
  })

  it('re-reads a ready plan while one of its steps regenerates', async () => {
    const steps = [
      promotionStep({ regenerating: false }),
      promotionStep({ position: 1, regenerating: true }),
    ]
    respondPromotion('GET', 200, promotionPlan({ status: 'READY', steps }))
    expect(await readsAfterOneInterval()).toBe(2)
  })

  it('stops reading a settled plan', async () => {
    respondPromotion('GET', 200, promotionPlan({ status: 'READY' }))
    expect(await readsAfterOneInterval()).toBe(1)
  })

  it('stops reading when the release has no plan', async () => {
    respondPromotion('GET', 404, undefined, {
      code: 'errors.promotion.plan_not_found',
    })
    expect(await readsAfterOneInterval()).toBe(1)
  })
})
