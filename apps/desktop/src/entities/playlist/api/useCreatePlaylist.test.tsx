import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/api/ApiError'
import type { RawRequestInput } from '@/shared/api/rawRequest'
import { type CreatePlaylistInput, useCreatePlaylist } from './useCreatePlaylist'

type CreateState = ReturnType<typeof useCreatePlaylist>

const raw = vi.hoisted(() => ({
  rawRequest: vi.fn<(input: RawRequestInput) => Promise<Response>>(),
}))

vi.mock('@/shared/api/rawRequest', () => raw)

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const created = { id: 'p1', title: 'Night drive', userId: 'u1', isPublic: false }

const answer = (body: unknown, status: number) =>
  raw.rawRequest.mockImplementation(async () => new Response(JSON.stringify(body), { status }))

let client: QueryClient
let unmount: () => void = () => undefined

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  answer(created, 201)
})

afterEach(() => {
  unmount()
  client.clear()
  raw.rawRequest.mockReset()
})

type Latest = { current?: CreateState }

/** Publishes the hook's state on every render. */
const Probe = ({ latest }: { latest: Latest }) => {
  latest.current = useCreatePlaylist()
  return null
}

/** Renders the hook and creates a playlist with it, settling the result. */
const create = async (input: CreatePlaylistInput) => {
  const latest: Latest = {}
  const root = createRoot(document.createElement('div'))
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <Probe latest={latest} />
      </QueryClientProvider>,
    )
  })
  unmount = () => act(() => root.unmount())
  const state = latest.current
  if (!state) throw new Error('useCreatePlaylist did not render')
  let outcome: Promise<unknown> = Promise.resolve()
  await act(async () => {
    outcome = state.mutateAsync(input)
    await outcome.catch(() => undefined)
  })
  return outcome
}

describe('useCreatePlaylist', () => {
  it('posts a private playlist when visibility is not given', async () => {
    await create({ title: 'Night drive', description: 'Late' })
    expect(raw.rawRequest).toHaveBeenCalledWith({
      method: 'POST',
      path: '/api/v1/playlists',
      body: { title: 'Night drive', description: 'Late', isPublic: false },
    })
  })

  it('posts the chosen visibility', async () => {
    await create({ title: 'Night drive', isPublic: true })
    expect(raw.rawRequest).toHaveBeenCalledWith(
      expect.objectContaining({ body: { title: 'Night drive', isPublic: true } }),
    )
  })

  it('resolves to the created playlist', async () => {
    await expect(create({ title: 'Night drive' })).resolves.toEqual(created)
  })

  it('fails with the status of a rejected request', async () => {
    answer({ message: 'Bad title' }, 400)
    const error = await create({ title: '' }).catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 400 })
  })

  it('refreshes the playlists after creating one', async () => {
    client.setQueryData(['playlists', 'mine'], [])
    client.setQueryData(['other'], 1)
    await create({ title: 'Night drive' })
    expect(client.getQueryState(['playlists', 'mine'])?.isInvalidated).toBe(true)
    expect(client.getQueryState(['other'])?.isInvalidated).toBe(false)
  })
})
