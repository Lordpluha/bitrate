import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  similar: {} as Record<string, unknown>,
}))
const report = vi.hoisted(() => vi.fn())
const playCollection = vi.hoisted(() => vi.fn())

vi.mock('@entities/Player', () => ({
  selectMusicPlayer: (value: unknown) => value,
  usePlayerStore: () => ({ currentTrack: { id: 'now' } }),
}))
vi.mock('@entities/Recommendation', () => ({
  RecommendationReasonLine: (): ReactNode => null,
  reportRecommendationEvent: report,
  useSimilarTracks: () => state.similar,
}))
vi.mock('@features/PlayCollection', () => ({
  usePlayCollection: () => playCollection,
}))
vi.mock('@/shared/hooks', () => ({
  useAuth: () => ({ isAuthenticated: true }),
}))

import { SimilarTracks } from './SimilarTracks'

const track = {
  artist: { id: 'a1', username: 'nova' },
  artistId: 'a1',
  cover: null,
  duration: 200,
  exploration: false,
  explicit: false,
  id: 't1',
  reason: { kind: 'SIMILAR_TO_TRACK' },
  title: 'Night Drive',
}

describe('SimilarTracks', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists similar tracks and plays one, recording what happened', async () => {
    state.similar = { data: [track], isError: false, isPending: false }
    render(<SimilarTracks />)

    expect(report).toHaveBeenCalledWith(
      expect.objectContaining({
        event: expect.objectContaining({ action: 'IMPRESSION', trackId: 't1' }),
      }),
    )

    await userEvent.click(screen.getByRole('button', { name: /Night Drive/ }))

    expect(playCollection).toHaveBeenCalledWith({
      id: 't1',
      kind: 'track',
      title: 'Night Drive',
    })
    expect(report).toHaveBeenLastCalledWith(
      expect.objectContaining({
        event: expect.objectContaining({ action: 'PLAY', surface: 'SIMILAR' }),
      }),
    )
  })

  it('says so when nothing is similar yet', () => {
    state.similar = { data: [], isError: false, isPending: false }
    render(<SimilarTracks />)

    expect(
      screen.getByText('Nothing similar yet — keep listening.'),
    ).toBeInTheDocument()
  })

  it('shows placeholders while loading and hides itself on error', () => {
    state.similar = { data: undefined, isError: false, isPending: true }
    const { container, rerender } = render(<SimilarTracks />)
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()

    state.similar = { data: undefined, isError: true, isPending: false }
    rerender(<SimilarTracks />)

    expect(screen.queryByText('Similar tracks')).not.toBeInTheDocument()
  })
})
