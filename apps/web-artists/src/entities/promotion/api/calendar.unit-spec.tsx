import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CalendarEntry } from '../model/promotion.schema'
import { usePromotionCalendar } from './calendar'
import {
  promotionArtistId,
  promotionReleaseId,
  renderPromotionHook,
  respondPromotion,
  stepId,
} from './plan.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

const entry: CalendarEntry = {
  stepId,
  releaseId: promotionReleaseId,
  releaseTitle: 'Golden Wind',
  cover: null,
  dueAt: '2026-10-05T14:50:31.000Z',
  offsetDays: -7,
  phase: 'PRE',
  kind: 'POST',
  channels: ['INSTAGRAM'],
  title: 'Teaser',
  state: 'APPROVED',
  aiGenerated: true,
}

describe('usePromotionCalendar', () => {
  it('loads the calendar by default and passes the abort signal', async () => {
    respondPromotion('GET', 200, [entry])
    const { result } = renderPromotionHook(() =>
      usePromotionCalendar(promotionArtistId),
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual([entry])
    expect(clientFetchClient.GET).toHaveBeenCalledWith(
      '/api/v1/artists/me/promotion/calendar',
      { signal: expect.any(AbortSignal) },
    )
  })

  it('caches under the artist calendar key', async () => {
    respondPromotion('GET', 200, [entry])
    const { result, queryClient } = renderPromotionHook(() =>
      usePromotionCalendar(promotionArtistId),
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(
      queryClient.getQueryData([
        'releases',
        promotionArtistId,
        'promotion',
        'calendar',
      ]),
    ).toEqual([entry])
  })

  it('reports a malformed calendar with the load key', async () => {
    respondPromotion('GET', 200, [{ stepId }])
    const { result } = renderPromotionHook(() =>
      usePromotionCalendar(promotionArtistId),
    )
    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error?.message).toBe('promotion.error.loadCalendar')
  })

  it('does not fetch while disabled', () => {
    respondPromotion('GET', 200, [entry])
    const { result } = renderPromotionHook(() =>
      usePromotionCalendar(promotionArtistId, false),
    )

    expect(result.current.fetchStatus).toBe('idle')
    expect(clientFetchClient.GET).not.toHaveBeenCalled()
  })
})
