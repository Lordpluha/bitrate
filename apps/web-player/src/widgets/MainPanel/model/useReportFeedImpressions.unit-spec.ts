import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const report = vi.hoisted(() => vi.fn())

vi.mock('@/entities/Recommendation', () => ({
  reportRecommendationEvent: report,
}))

import type { RecommendationsFeed } from '@/entities/Discovery'
import { useReportFeedImpressions } from './useReportFeedImpressions'

const sections = [
  {
    id: 'made-for-you',
    items: [
      { id: 'genre-pick', title: 'Genre pick' },
      {
        exploration: true,
        id: 'recommended',
        reason: { kind: 'POPULAR' as const },
        title: 'Recommended',
      },
    ],
    title: 'Made for you',
  },
] as unknown as RecommendationsFeed['sections']

describe('useReportFeedImpressions', () => {
  beforeEach(() => report.mockReset())

  it('records only the recommended tracks the feed shows, with their place', () => {
    renderHook(() => useReportFeedImpressions({ enabled: true, sections }))

    expect(report).toHaveBeenCalledTimes(1)
    expect(report).toHaveBeenCalledWith({
      event: {
        action: 'IMPRESSION',
        exploration: true,
        position: 1,
        reasonKind: 'POPULAR',
        surface: 'FEED',
        trackId: 'recommended',
      },
    })
  })

  it('records nothing for a signed-out listener or before the feed loads', () => {
    renderHook(() => useReportFeedImpressions({ enabled: false, sections }))
    renderHook(() =>
      useReportFeedImpressions({ enabled: true, sections: undefined }),
    )

    expect(report).not.toHaveBeenCalled()
  })

  it('records the same answer once across re-renders', () => {
    const { rerender } = renderHook(() =>
      useReportFeedImpressions({ enabled: true, sections }),
    )

    rerender()

    expect(report).toHaveBeenCalledTimes(1)
  })
})
