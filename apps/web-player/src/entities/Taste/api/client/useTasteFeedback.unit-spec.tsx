import {
  MutationCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ DELETE: vi.fn(), PUT: vi.fn() }))
const success = vi.hoisted(() => vi.fn())

vi.mock('@/shared/api/client', () => ({ clientFetchClient: api }))
vi.mock('@bitrate/ui-react', () => ({ toast: { success } }))

import type { TasteFeedback } from '@/entities/Taste/model/tasteFeedback'
import { useTasteFeedback } from './useTasteFeedback'

const Probe = (input: TasteFeedback) => {
  const giveFeedback = useTasteFeedback()
  return (
    <button onClick={() => giveFeedback(input)} type="button">
      send
    </button>
  )
}

const send = async (input: TasteFeedback, queryClient = new QueryClient()) => {
  const view = render(
    <QueryClientProvider client={queryClient}>
      <Probe {...input} />
    </QueryClientProvider>,
  )
  await userEvent.click(screen.getByRole('button', { name: 'send' }))
  /** The menu that sends the feedback closes at once. */
  view.unmount()
}

describe('useTasteFeedback', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.PUT.mockResolvedValue({ response: { ok: true, status: 204 } })
    api.DELETE.mockResolvedValue({ response: { ok: true, status: 204 } })
  })

  it('hides an artist and can take it back after the menu closed', async () => {
    await send({ feedback: 'notInterested', id: 'a1', kind: 'artists' })

    const path = '/api/v1/me/taste/not-interested/{kind}/{id}'
    const init = { params: { path: { id: 'a1', kind: 'artists' } } }
    expect(api.PUT).toHaveBeenCalledWith(path, init)
    await waitFor(() => expect(success).toHaveBeenCalledTimes(1))

    success.mock.calls[0]?.[1].action.onClick()

    await waitFor(() => expect(api.DELETE).toHaveBeenCalledWith(path, init))
    expect(success).toHaveBeenCalledTimes(1)
  })

  it('reloads only the recommendations', async () => {
    const queryClient = new QueryClient()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')

    await send(
      { feedback: 'notInterested', id: 't1', kind: 'tracks' },
      queryClient,
    )

    await waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: ['discovery', 'feed'],
      }),
    )
  })

  it('leaves a playlist out of the taste profile', async () => {
    await send({ feedback: 'exclusion', id: 'p1', kind: 'playlists' })

    expect(api.PUT).toHaveBeenCalledWith(
      '/api/v1/me/taste/exclusions/{kind}/{id}',
      { params: { path: { id: 'p1', kind: 'playlists' } } },
    )
  })

  it('does not claim success when the request fails', async () => {
    api.PUT.mockResolvedValue({ response: { ok: false, status: 500 } })

    await send({ feedback: 'notInterested', id: 't1', kind: 'tracks' })

    await waitFor(() => expect(api.PUT).toHaveBeenCalled())
    expect(success).not.toHaveBeenCalled()
  })

  it('gives the error toast its own message when saving fails', async () => {
    api.PUT.mockResolvedValue({ response: { ok: false, status: 500 } })
    const onError = vi.fn()
    const queryClient = new QueryClient({
      mutationCache: new MutationCache({ onError }),
    })

    await send(
      { feedback: 'notInterested', id: 't1', kind: 'tracks' },
      queryClient,
    )

    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1))
    expect(onError.mock.calls[0]?.[3].meta).toEqual({
      errorMessage: 'Not saved. Try again in a moment.',
    })
  })
})
