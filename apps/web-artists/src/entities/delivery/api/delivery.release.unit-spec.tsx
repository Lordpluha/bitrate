import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useReleaseDelivery } from './delivery'
import {
  deliveryArtistId,
  otherReleaseId,
  releaseId,
  renderDeliveryHook,
  respondDelivery,
  savedDelivery,
} from './delivery.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

async function loadDelivery() {
  const rendered = renderDeliveryHook(() =>
    useReleaseDelivery(deliveryArtistId, releaseId),
  )
  await waitFor(() => expect(rendered.result.current.isPending).toBe(false))
  return rendered
}

const failureOf = async () =>
  (await loadDelivery()).result.current.error?.message

describe('useReleaseDelivery', () => {
  it('loads the delivery of one release under the artist scope', async () => {
    respondDelivery('GET', 200, savedDelivery)
    const { result, queryClient } = await loadDelivery()

    expect(result.current.data).toEqual(savedDelivery)
    expect(
      queryClient.getQueryData([
        'releases',
        deliveryArtistId,
        'delivery',
        'release',
        releaseId,
      ]),
    ).toEqual(savedDelivery)
    expect(clientFetchClient.GET).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/delivery',
      { params: { path: { id: releaseId } }, signal: expect.any(AbortSignal) },
    )
  })

  it('reports a release that no longer exists', async () => {
    respondDelivery('GET', 404, savedDelivery)
    expect(await failureOf()).toBe('release.error.gone')
  })

  it('fails once without retrying when the API refuses a valid body', async () => {
    respondDelivery('GET', 500, savedDelivery)
    expect(await failureOf()).toBe('delivery.error.load')
    expect(clientFetchClient.GET).toHaveBeenCalledTimes(1)
  })

  it('fails when an accepted response is not a delivery', async () => {
    respondDelivery('GET', 200, { releaseId })
    expect(await failureOf()).toBe('delivery.error.load')
  })

  it('fails when the delivery belongs to another release', async () => {
    respondDelivery('GET', 200, { ...savedDelivery, releaseId: otherReleaseId })
    expect(await failureOf()).toBe('delivery.error.load')
  })
})
