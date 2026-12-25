import { describe, expect, it } from 'vitest'
import { deliveryDestinations, destinationLabels } from './destinations'

describe('delivery destinations', () => {
  it('gives every store a display label in display order', () => {
    expect(
      deliveryDestinations.map((destination) => destinationLabels[destination]),
    ).toEqual([
      'Spotify',
      'Apple Music',
      'YouTube Music',
      'Amazon Music',
      'Deezer',
      'TIDAL',
    ])
  })
})
