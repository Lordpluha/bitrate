import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useSaveDeliveryPlan } from './delivery'
import {
  deliveryArtistId,
  failDeliveryNetwork,
  otherReleaseId,
  planInput,
  releaseId,
  renderDeliveryHook,
  respondDelivery,
  savedDelivery,
} from './delivery.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

/** Saved two hours after the version the editor read, written with an offset. */
const newerUpdatedAt = '2026-10-05T18:50:30+02:00'

const planResult = (
  release: { id: string; updatedAt: string } = {
    id: releaseId,
    updatedAt: newerUpdatedAt,
  },
  delivery = savedDelivery,
) => ({ release, delivery })

/** An idle mutation is not pending either, so this waits for the settled error. */
async function failureOf() {
  const { result } = renderDeliveryHook(() =>
    useSaveDeliveryPlan(deliveryArtistId),
  )
  result.current.mutate({ id: releaseId, input: planInput })
  await waitFor(() => expect(result.current.isError).toBe(true))
  return result.current.error?.message
}

describe('useSaveDeliveryPlan', () => {
  it('returns the saved delivery and refreshes only this artist', async () => {
    respondDelivery('PUT', 200, planResult())
    const { result, queryClient } = renderDeliveryHook(() =>
      useSaveDeliveryPlan(deliveryArtistId),
    )
    queryClient.setQueryData(['releases', deliveryArtistId, 'list'], [])
    queryClient.setQueryData(['releases', 'artist-2', 'list'], [])
    result.current.mutate({ id: releaseId, input: planInput })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(savedDelivery)
    const state = (artist: string) =>
      queryClient.getQueryState(['releases', artist, 'list'])
    expect(state(deliveryArtistId)?.isInvalidated).toBe(true)
    expect(state('artist-2')?.isInvalidated).toBe(false)
    expect(clientFetchClient.PUT).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/delivery-plan',
      {
        params: { path: { id: releaseId } },
        body: planInput,
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('reports a lost request as unconfirmed, without retrying', async () => {
    failDeliveryNetwork('PUT')
    expect(await failureOf()).toBe('delivery.error.unconfirmed')
    expect(clientFetchClient.PUT).toHaveBeenCalledTimes(1)
  })

  it.each([
    [409, 'delivery.error.stale'],
    [404, 'release.error.gone'],
    [400, 'delivery.error.invalid'],
    [500, 'delivery.error.unconfirmed'],
  ])('maps status %i to %s even with a valid body', async (status, key) => {
    respondDelivery('PUT', status, planResult())
    expect(await failureOf()).toBe(key)
  })

  it.each([
    ['a body that is not a plan result', { delivery: savedDelivery }],
    [
      'another release version',
      planResult({ id: otherReleaseId, updatedAt: newerUpdatedAt }),
    ],
    [
      'a delivery of another release',
      planResult(undefined, { ...savedDelivery, releaseId: otherReleaseId }),
    ],
    [
      'the version the editor started from',
      planResult({ id: releaseId, updatedAt: planInput.expectedUpdatedAt }),
    ],
    [
      'an older version',
      planResult({ id: releaseId, updatedAt: '2026-10-05T14:50:29.000Z' }),
    ],
  ])('reports %s as unconfirmed', async (_case, body) => {
    respondDelivery('PUT', 200, body)
    expect(await failureOf()).toBe('delivery.error.unconfirmed')
  })
})
