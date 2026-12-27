import { focusManager, onlineManager } from '@tanstack/react-query'
import { act, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getContributor } from './contributors'
import { contributorId, id, participant, release } from './contributors.fixture'
import { useContributor } from './useContributor'
import { artistId, renderWithClient } from './useReleaseRights.fixture'

vi.mock('./contributors', () => ({
  creditSelf: vi.fn(),
  getContributor: vi.fn(),
  removeContributor: vi.fn(),
  saveContributor: vi.fn(),
}))

const loaded = { release, participant }
const contributorKey = ['releases', artistId, 'contributor', id, contributorId]

async function mountLoaded() {
  vi.mocked(getContributor).mockResolvedValue(loaded as never)
  const rendered = renderWithClient(() =>
    useContributor(artistId, id, contributorId),
  )
  await waitFor(() => expect(rendered.result.current.isSuccess).toBe(true))
  return rendered
}

/** Lets the client's async focus/online listeners run before asserting nothing refetched. */
const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)))

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  focusManager.setFocused(undefined)
  onlineManager.setOnline(true)
})

describe('useContributor', () => {
  it('reads the contributor of the release and caches it under the artist scope', async () => {
    const { client, result } = await mountLoaded()
    expect(result.current.data).toEqual(loaded)
    expect(getContributor).toHaveBeenCalledWith(
      id,
      contributorId,
      expect.any(AbortSignal),
    )
    expect(client.getQueryData(contributorKey)).toEqual(loaded)
  })

  it('is read again when the artist music scope is refreshed', async () => {
    const { client } = await mountLoaded()
    await act(() =>
      client.invalidateQueries({ queryKey: ['releases', artistId] }),
    )
    expect(getContributor).toHaveBeenCalledTimes(2)
  })

  it('fails once without retrying', async () => {
    vi.mocked(getContributor).mockRejectedValue(
      new Error('release.error.contributorGone'),
    )
    const { result } = renderWithClient(() =>
      useContributor(artistId, id, contributorId),
    )
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('release.error.contributorGone')
    expect(getContributor).toHaveBeenCalledOnce()
  })

  it('does not re-read the form when the window regains focus', async () => {
    await mountLoaded()
    act(() => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
    })
    await settle()
    expect(getContributor).toHaveBeenCalledOnce()
  })

  it('does not re-read the form when the network comes back', async () => {
    await mountLoaded()
    act(() => {
      onlineManager.setOnline(false)
      onlineManager.setOnline(true)
    })
    await settle()
    expect(getContributor).toHaveBeenCalledOnce()
  })
})
