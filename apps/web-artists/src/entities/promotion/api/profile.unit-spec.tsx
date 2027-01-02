import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AiAllowance, PromotionProfile } from '../model/promotion.schema'
import {
  promotionArtistId,
  renderPromotionHook,
  respondPromotion,
} from './plan.fixture'
import { respondWrite } from './posts.fixture'
import {
  useAiAllowance,
  usePromotionProfile,
  useSavePromotionProfile,
} from './profile'

afterEach(() => {
  vi.restoreAllMocks()
})

const key = (...rest: string[]) => [
  'releases',
  promotionArtistId,
  'promotion',
  ...rest,
]

const profile: PromotionProfile = {
  goal: 'STREAMS',
  channels: ['INSTAGRAM', 'TIKTOK'],
  weeklyHours: 3,
  countries: ['UA'],
  audience: null,
  voiceWords: ['warm'],
  voiceExamples: [],
  voiceForm: 'NEUTRAL',
  updatedAt: '2026-10-05T14:50:31.000Z',
}

const { updatedAt: _updatedAt, ...profileInput } = profile

describe('usePromotionProfile', () => {
  it('loads the profile by default with the abort signal and caches it', async () => {
    respondPromotion('GET', 200, profile)
    const { result, queryClient } = renderPromotionHook(() =>
      usePromotionProfile(promotionArtistId),
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(profile)
    expect(queryClient.getQueryData(key('profile'))).toEqual(profile)
    expect(clientFetchClient.GET).toHaveBeenCalledWith(
      '/api/v1/artists/me/promotion-profile',
      { signal: expect.any(AbortSignal) },
    )
  })

  it('answers null before the profile is set up', async () => {
    respondPromotion('GET', 404, undefined, { code: 'errors.not_found' })
    const { result } = renderPromotionHook(() =>
      usePromotionProfile(promotionArtistId),
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toBeNull()
  })

  it('reports any other failure with the load key', async () => {
    respondPromotion('GET', 500, undefined)
    const { result } = renderPromotionHook(() =>
      usePromotionProfile(promotionArtistId),
    )
    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error?.message).toBe('promotion.error.loadProfile')
  })

  it('does not fetch while disabled', () => {
    respondPromotion('GET', 200, profile)
    const { result } = renderPromotionHook(() =>
      usePromotionProfile(promotionArtistId, false),
    )

    expect(result.current.fetchStatus).toBe('idle')
    expect(clientFetchClient.GET).not.toHaveBeenCalled()
  })
})

describe('useSavePromotionProfile', () => {
  it('puts the profile and caches the answered one', async () => {
    respondWrite('PUT', 200, profile)
    const { result, queryClient } = renderPromotionHook(() =>
      useSavePromotionProfile(promotionArtistId),
    )
    result.current.mutate(profileInput)
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(queryClient.getQueryData(key('profile'))).toEqual(profile)
    expect(clientFetchClient.PUT).toHaveBeenCalledWith(
      '/api/v1/artists/me/promotion-profile',
      { body: profileInput, signal: expect.any(AbortSignal) },
    )
  })

  it('fails once without retrying and reports the save key', async () => {
    respondWrite('PUT', 500, undefined)
    const { result } = renderPromotionHook(() =>
      useSavePromotionProfile(promotionArtistId),
    )
    result.current.mutate(profileInput)
    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error?.message).toBe('promotion.error.saveProfile')
    expect(clientFetchClient.PUT).toHaveBeenCalledTimes(1)
  })
})

describe('useAiAllowance', () => {
  it('loads the allowance with the abort signal and caches it', async () => {
    const allowance: AiAllowance = {
      usedMicroUsd: 120_000,
      limitMicroUsd: 2_000_000,
      resetsAt: '2026-11-01T00:00:00.000Z',
      enabled: true,
    }
    respondPromotion('GET', 200, allowance)
    const { result, queryClient } = renderPromotionHook(() =>
      useAiAllowance(promotionArtistId),
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(allowance)
    expect(queryClient.getQueryData(key('allowance'))).toEqual(allowance)
    expect(clientFetchClient.GET).toHaveBeenCalledWith(
      '/api/v1/artists/me/promotion/allowance',
      { signal: expect.any(AbortSignal) },
    )
  })

  it('reports a malformed allowance with the load key', async () => {
    respondPromotion('GET', 200, { enabled: true })
    const { result } = renderPromotionHook(() =>
      useAiAllowance(promotionArtistId),
    )
    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error?.message).toBe('promotion.error.loadAllowance')
  })
})
