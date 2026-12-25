import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  promotionArtistId,
  promotionReleaseId,
  renderPromotionHook,
  stepId,
} from './plan.fixture'
import {
  reportPostAction,
  useRequestTranslation,
  useUpdateTranslation,
} from './posts'
import { postId, respondWrite, stepPosts, translationId } from './posts.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

const ref = {
  artistId: promotionArtistId,
  releaseId: promotionReleaseId,
  stepId,
}

const postsKey = ['releases', promotionArtistId, 'promotion', 'posts', stepId]

describe('useRequestTranslation', () => {
  it('posts the language for the post and caches the answered drafts', async () => {
    const posts = stepPosts()
    respondWrite('POST', 201, posts)
    const { result, queryClient } = renderPromotionHook(() =>
      useRequestTranslation(ref),
    )
    result.current.mutate({ postId, language: 'pl' })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(queryClient.getQueryData(postsKey)).toEqual(posts)
    expect(clientFetchClient.POST).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{releaseId}/promotion/steps/{stepId}/posts/{postId}/translations',
      {
        params: { path: { releaseId: promotionReleaseId, stepId, postId } },
        body: { language: 'pl' },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('reports a malformed answer with the translate key', async () => {
    respondWrite('POST', 201, { stepId })
    const { result } = renderPromotionHook(() => useRequestTranslation(ref))
    result.current.mutate({ postId, language: 'uk' })
    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error?.message).toBe('promotion.error.translate')
  })
})

describe('useUpdateTranslation', () => {
  it('patches the translation with the edit and caches the answered drafts', async () => {
    const posts = stepPosts()
    respondWrite('PATCH', 200, posts)
    const { result, queryClient } = renderPromotionHook(() =>
      useUpdateTranslation(ref),
    )
    const input = { rating: -1 as const }
    result.current.mutate({ translationId, input })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(queryClient.getQueryData(postsKey)).toEqual(posts)
    expect(clientFetchClient.PATCH).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{releaseId}/promotion/steps/{stepId}/translations/{translationId}',
      {
        params: {
          path: { releaseId: promotionReleaseId, stepId, translationId },
        },
        body: input,
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('reports a malformed answer with the save key', async () => {
    respondWrite('PATCH', 200, { stepId })
    const { result } = renderPromotionHook(() => useUpdateTranslation(ref))
    result.current.mutate({ translationId, input: { text: 'Вже' } })
    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error?.message).toBe(
      'promotion.error.saveTranslation',
    )
  })
})

describe('reportPostAction', () => {
  it('reports the action for the post', () => {
    respondWrite('POST', 204, undefined)
    reportPostAction(
      { releaseId: promotionReleaseId, stepId },
      postId,
      'copied',
    )

    expect(clientFetchClient.POST).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{releaseId}/promotion/steps/{stepId}/posts/{postId}/actions',
      {
        params: { path: { releaseId: promotionReleaseId, stepId, postId } },
        body: { action: 'copied' },
      },
    )
  })

  it('swallows a failed report', async () => {
    vi.spyOn(clientFetchClient, 'POST').mockRejectedValue(new Error('offline'))

    expect(() =>
      reportPostAction(
        { releaseId: promotionReleaseId, stepId },
        postId,
        'exported',
      ),
    ).not.toThrow()
    await vi.waitFor(() => expect(clientFetchClient.POST).toHaveBeenCalled())
  })
})
