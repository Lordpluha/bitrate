import { focusManager, onlineManager } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getRelease } from './releases'
import { useRelease } from './useReleases'
import {
  artistId,
  detailKey,
  release,
  releaseId,
  setupClient,
} from './useReleases.fixture'

vi.mock('./releases', () => ({
  getRelease: vi.fn(),
  updateRelease: vi.fn(),
  deleteRelease: vi.fn(),
  createRelease: vi.fn(),
}))

const load = vi.mocked(getRelease)

/** Lets the client's async focus and online listeners start any refetch. */
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })

function mount() {
  const { client, wrapper } = setupClient(false)
  const hook = renderHook(() => useRelease(artistId, releaseId), { wrapper })
  return { client, hook }
}

describe('useRelease', () => {
  beforeEach(() => {
    load.mockReset()
  })

  afterEach(() => {
    focusManager.setFocused(undefined)
    onlineManager.setOnline(true)
  })

  it('reads the release by id under its artist detail key', async () => {
    load.mockResolvedValue(release)
    const { client, hook } = mount()
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    expect(hook.result.current.data).toEqual(release)
    expect(load).toHaveBeenCalledWith(releaseId, expect.any(AbortSignal))
    expect(client.getQueryData(detailKey(releaseId))).toEqual(release)
  })

  it('fails on the first error without retrying', async () => {
    load.mockRejectedValue(new Error('release.error.gone'))
    const { hook } = mount()
    await waitFor(() => expect(hook.result.current.isError).toBe(true))
    expect(load).toHaveBeenCalledOnce()
  })

  it('does not read again when the window regains focus', async () => {
    load.mockResolvedValue(release)
    const { hook } = mount()
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    act(() => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
    })
    await settle()
    expect(hook.result.current.isFetching).toBe(false)
    expect(load).toHaveBeenCalledOnce()
  })

  it('does not read again when the connection comes back', async () => {
    load.mockResolvedValue(release)
    const { hook } = mount()
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    act(() => {
      onlineManager.setOnline(false)
      onlineManager.setOnline(true)
    })
    await settle()
    expect(hook.result.current.isFetching).toBe(false)
    expect(load).toHaveBeenCalledOnce()
  })
})
