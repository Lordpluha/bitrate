import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRelease, deleteRelease, updateRelease } from './releases'
import {
  useCreateRelease,
  useDeleteRelease,
  useUpdateRelease,
} from './useReleases'
import {
  artistId,
  detailKey,
  listKey,
  otherArtistId,
  otherArtistKey,
  otherReleaseId,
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

const update = vi.mocked(updateRelease)
const remove = vi.mocked(deleteRelease)
const create = vi.mocked(createRelease)
const otherArtistDetail = ['releases', otherArtistId, 'detail', releaseId]
const input = { expectedUpdatedAt: release.updatedAt }
const createValues = { title: 'Steel Ball Run', type: 'SINGLE' as const }

beforeEach(() => {
  vi.resetAllMocks()
})

describe('useUpdateRelease', () => {
  it('stores the saved release and refreshes only the artist lists', async () => {
    update.mockResolvedValue(release)
    const { client, wrapper, invalidated } = setupClient()
    const hook = renderHook(() => useUpdateRelease(artistId), { wrapper })
    await hook.result.current.mutateAsync({ id: releaseId, input })
    expect(client.getQueryData(detailKey(releaseId))).toEqual(release)
    expect(invalidated(listKey)).toBe(true)
    expect(invalidated(detailKey(releaseId))).toBe(false)
    expect(invalidated(detailKey(otherReleaseId))).toBe(false)
    expect(invalidated(otherArtistKey)).toBe(false)
  })

  it('fails on the first error without retrying', async () => {
    update.mockRejectedValue(new Error('release.error.stale'))
    const { wrapper } = setupClient()
    const hook = renderHook(() => useUpdateRelease(artistId), { wrapper })
    hook.result.current.mutate({ id: releaseId, input })
    await waitFor(() => expect(hook.result.current.isError).toBe(true))
    expect(update).toHaveBeenCalledOnce()
  })
})

describe('useDeleteRelease', () => {
  it('drops the deleted release reads and refreshes the artist releases', async () => {
    remove.mockResolvedValue(undefined)
    const { client, wrapper, invalidated } = setupClient()
    const hook = renderHook(() => useDeleteRelease(artistId), { wrapper })
    await hook.result.current.mutateAsync({ id: releaseId, input })
    expect(remove.mock.calls[0]?.[0]).toEqual({ id: releaseId, input })
    expect(client.getQueryState(detailKey(releaseId))).toBeUndefined()
    expect(client.getQueryState(listKey)).toBeDefined()
    expect(invalidated(listKey)).toBe(true)
    expect(invalidated(detailKey(otherReleaseId))).toBe(true)
    expect(client.getQueryState(otherArtistDetail)).toBeDefined()
    expect(invalidated(otherArtistDetail)).toBe(false)
    expect(invalidated(otherArtistKey)).toBe(false)
  })

  it('fails on the first error without retrying', async () => {
    remove.mockRejectedValue(new Error('release.error.deleteStale'))
    const { client, wrapper } = setupClient()
    const hook = renderHook(() => useDeleteRelease(artistId), { wrapper })
    hook.result.current.mutate({ id: releaseId, input })
    await waitFor(() => expect(hook.result.current.isError).toBe(true))
    expect(remove).toHaveBeenCalledOnce()
    expect(client.getQueryState(detailKey(releaseId))).toBeDefined()
  })
})

describe('useCreateRelease', () => {
  it('refreshes the artist releases once the draft exists', async () => {
    create.mockResolvedValue(release)
    const { wrapper, invalidated } = setupClient()
    const hook = renderHook(() => useCreateRelease(artistId), { wrapper })
    await expect(hook.result.current.mutateAsync(createValues)).resolves.toBe(
      release,
    )
    expect(invalidated(listKey)).toBe(true)
    expect(invalidated(detailKey(releaseId))).toBe(true)
    expect(invalidated(otherArtistKey)).toBe(false)
  })

  it('fails on the first error without retrying', async () => {
    create.mockRejectedValue(new Error('release.error.createInvalid'))
    const { wrapper } = setupClient()
    const hook = renderHook(() => useCreateRelease(artistId), { wrapper })
    hook.result.current.mutate(createValues)
    await waitFor(() => expect(hook.result.current.isError).toBe(true))
    expect(create).toHaveBeenCalledOnce()
  })
})
