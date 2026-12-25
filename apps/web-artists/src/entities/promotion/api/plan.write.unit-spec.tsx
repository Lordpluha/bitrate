import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useRegenerateStep, useRequestPlan } from './plan'
import {
  promotionArtistId,
  promotionPlan,
  promotionReleaseId,
  renderPromotionHook,
  respondPromotion,
  stepId,
} from './plan.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

const key = (...rest: string[]) => [
  'releases',
  promotionArtistId,
  'promotion',
  ...rest,
]

describe('useRequestPlan', () => {
  it('posts for the release and caches the answered plan', async () => {
    const plan = promotionPlan({ version: 2 })
    respondPromotion('POST', 201, plan)
    const { result, queryClient } = renderPromotionHook(() =>
      useRequestPlan(promotionArtistId, promotionReleaseId),
    )
    queryClient.setQueryData(key('calendar'), [])
    queryClient.setQueryData(key('allowance'), null)
    queryClient.setQueryData(key('profile'), null)
    result.current.mutate(undefined)
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(plan)
    expect(queryClient.getQueryData(key('plan', promotionReleaseId))).toEqual(
      plan,
    )
    const invalidated = (...rest: string[]) =>
      queryClient.getQueryState(key(...rest))?.isInvalidated
    expect(invalidated('calendar')).toBe(true)
    expect(invalidated('allowance')).toBe(true)
    expect(invalidated('profile')).toBe(false)
    expect(clientFetchClient.POST).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{releaseId}/promotion/plans',
      {
        params: { path: { releaseId: promotionReleaseId } },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('reports a malformed plan with the generate key', async () => {
    respondPromotion('POST', 201, { id: 'not-a-plan' })
    const { result } = renderPromotionHook(() =>
      useRequestPlan(promotionArtistId, promotionReleaseId),
    )
    result.current.mutate(undefined)
    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error?.message).toBe('promotion.error.generate')
  })
})

describe('useRegenerateStep', () => {
  async function regenerate(hint?: string) {
    const plan = promotionPlan()
    respondPromotion('POST', 200, plan)
    const { result } = renderPromotionHook(() =>
      useRegenerateStep(promotionArtistId, promotionReleaseId),
    )
    result.current.mutate({ stepId, hint })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(plan)
  }

  const expectBody = (body: object) =>
    expect(clientFetchClient.POST).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{releaseId}/promotion/steps/{stepId}/regenerate',
      {
        params: { path: { releaseId: promotionReleaseId, stepId } },
        body,
        signal: expect.any(AbortSignal),
      },
    )

  it('sends the hint with the step', async () => {
    await regenerate('shorter, more upbeat')
    expectBody({ hint: 'shorter, more upbeat' })
  })

  it('sends an empty body without a hint', async () => {
    await regenerate()
    expectBody({})
  })
})
