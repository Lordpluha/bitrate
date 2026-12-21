import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useDistribution } from './delivery'
import {
  deliveryArtistId,
  renderDeliveryHook,
  respondDelivery,
  savedDelivery,
} from './delivery.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

const pageOf = (page: number) => ({
  data: [savedDelivery],
  total: 21,
  page,
  limit: 20,
})

async function loadPage(page: number) {
  const rendered = renderDeliveryHook(() =>
    useDistribution(deliveryArtistId, page),
  )
  await waitFor(() => expect(rendered.result.current.isPending).toBe(false))
  return rendered
}

const failureOf = async (page: number) =>
  (await loadPage(page)).result.current.error?.message

describe('useDistribution', () => {
  it('loads one page of twenty under the artist scope', async () => {
    respondDelivery('GET', 200, pageOf(2))
    const { result, queryClient } = await loadPage(2)

    expect(result.current.data).toEqual(pageOf(2))
    expect(
      queryClient.getQueryData([
        'releases',
        deliveryArtistId,
        'delivery',
        'list',
        2,
      ]),
    ).toEqual(pageOf(2))
    expect(clientFetchClient.GET).toHaveBeenCalledWith(
      '/api/v1/artists/me/distribution',
      {
        params: { query: { page: 2, limit: 20 } },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('fails when the API refuses even with a page in the body', async () => {
    respondDelivery('GET', 500, pageOf(1))
    expect(await failureOf(1)).toBe('delivery.error.loadList')
  })

  it('fails when an accepted response is not a page', async () => {
    respondDelivery('GET', 200, { data: [] })
    expect(await failureOf(1)).toBe('delivery.error.loadList')
  })

  it('fails when the API answers with another page', async () => {
    respondDelivery('GET', 200, pageOf(1))
    expect(await failureOf(2)).toBe('delivery.error.loadList')
  })
})
