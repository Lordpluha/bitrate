import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  promotionArtistId,
  promotionReleaseId,
  renderPromotionHook,
  stepId,
} from './plan.fixture'
import { useRequestPosts, useUpdatePost } from './posts'
import { postId, respondWrite, stepPosts } from './posts.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

const ref = {
  artistId: promotionArtistId,
  releaseId: promotionReleaseId,
  stepId,
}

const key = (...rest: string[]) => [
  'releases',
  promotionArtistId,
  'promotion',
  ...rest,
]

describe('useRequestPosts', () => {
  it('posts for the step, caches the drafts and refreshes the allowance only', async () => {
    const posts = stepPosts({ status: 'GENERATING', posts: [] })
    respondWrite('POST', 201, posts)
    const { result, queryClient } = renderPromotionHook(() =>
      useRequestPosts(ref),
    )
    queryClient.setQueryData(key('allowance'), null)
    queryClient.setQueryData(key('profile'), null)
    result.current.mutate(undefined)
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(posts)
    expect(queryClient.getQueryData(key('posts', stepId))).toEqual(posts)
    const invalidated = (...rest: string[]) =>
      queryClient.getQueryState(key(...rest))?.isInvalidated
    expect(invalidated('allowance')).toBe(true)
    expect(invalidated('profile')).toBe(false)
    expect(clientFetchClient.POST).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{releaseId}/promotion/steps/{stepId}/posts',
      {
        params: { path: { releaseId: promotionReleaseId, stepId } },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('fails once without retrying and reports the write key', async () => {
    respondWrite('POST', 500, undefined)
    const { result } = renderPromotionHook(() => useRequestPosts(ref))
    result.current.mutate(undefined)
    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error?.message).toBe('promotion.error.writePosts')
    expect(clientFetchClient.POST).toHaveBeenCalledTimes(1)
  })
})

describe('useUpdatePost', () => {
  it('patches the post with the edit and caches the answered drafts', async () => {
    const posts = stepPosts()
    respondWrite('PATCH', 200, posts)
    const { result, queryClient } = renderPromotionHook(() =>
      useUpdatePost(ref),
    )
    const input = { text: 'Out now' }
    result.current.mutate({ postId, input })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(queryClient.getQueryData(key('posts', stepId))).toEqual(posts)
    expect(clientFetchClient.PATCH).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{releaseId}/promotion/steps/{stepId}/posts/{postId}',
      {
        params: { path: { releaseId: promotionReleaseId, stepId, postId } },
        body: input,
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('reports a malformed answer with the save key', async () => {
    respondWrite('PATCH', 200, { stepId })
    const { result } = renderPromotionHook(() => useUpdatePost(ref))
    result.current.mutate({ postId, input: { text: 'Out now' } })
    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error?.message).toBe('promotion.error.savePost')
  })
})
