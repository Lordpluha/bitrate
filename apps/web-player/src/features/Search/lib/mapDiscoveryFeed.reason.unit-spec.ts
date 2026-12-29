import { describe, expect, it } from 'vitest'
import { mapDiscoveryFeedItem } from './mapDiscoveryFeed'

const track = {
  artistId: 'a1',
  cover: null,
  id: 't1',
  title: 'Night Drive',
}

describe('mapDiscoveryFeedItem', () => {
  it('keeps a recommended track’s reason and exploration flag for the card', () => {
    const card = mapDiscoveryFeedItem('made-for-you', {
      ...track,
      exploration: true,
      reason: { kind: 'POPULAR' },
    })

    expect(card).toEqual(
      expect.objectContaining({
        exploration: true,
        playKind: 'track',
        reason: { kind: 'POPULAR' },
      }),
    )
  })

  it('leaves the reason out for tracks from the genre feed', () => {
    const card = mapDiscoveryFeedItem('made-for-you', track)

    expect(card.reason).toBeUndefined()
  })
})
