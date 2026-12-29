import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { usePromotionPlan } from './plan'
import {
  promotionArtistId,
  promotionPlan,
  promotionReleaseId,
  renderPromotionHook,
  respondPromotion,
} from './plan.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

const notFound = { code: 'errors.promotion.plan_not_found' }

async function loadPlan(enabled?: boolean) {
  const rendered = renderPromotionHook(() =>
    usePromotionPlan(promotionArtistId, promotionReleaseId, enabled),
  )
  await waitFor(() => expect(rendered.result.current.isPending).toBe(false))
  return rendered.result.current
}

describe('usePromotionPlan', () => {
  it('loads the latest plan of the release by default', async () => {
    const plan = promotionPlan()
    respondPromotion('GET', 200, plan)
    const state = await loadPlan()

    expect(state.data).toEqual(plan)
    expect(clientFetchClient.GET).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{releaseId}/promotion/plans/latest',
      {
        params: { path: { releaseId: promotionReleaseId } },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('answers null for a release without a plan', async () => {
    respondPromotion('GET', 404, undefined, notFound)
    const state = await loadPlan()

    expect(state.isSuccess).toBe(true)
    expect(state.data).toBeNull()
  })

  it('reports any other 404 as a load failure', async () => {
    respondPromotion('GET', 404, undefined, { code: 'errors.release.gone' })
    const state = await loadPlan()

    expect(state.error?.message).toBe('promotion.error.loadPlan')
  })

  it('reports the plan-not-found code on another status as an error', async () => {
    respondPromotion('GET', 500, undefined, notFound)
    const state = await loadPlan()

    expect(state.isError).toBe(true)
    expect(state.error?.message).toBe('errors.promotion.plan_not_found')
  })

  it('does not fetch while disabled', () => {
    respondPromotion('GET', 200, promotionPlan())
    const { result } = renderPromotionHook(() =>
      usePromotionPlan(promotionArtistId, promotionReleaseId, false),
    )

    expect(result.current.fetchStatus).toBe('idle')
    expect(clientFetchClient.GET).not.toHaveBeenCalled()
  })
})
