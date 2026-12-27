import type { Genre } from '@domain/genre'

/** A genre nothing is tagged with yet, so it can still be deleted. */
export function genre(overrides: Partial<Genre> = {}): Genre {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    slug: 'dream-pop',
    name: 'Dream pop',
    description: 'Hazy, reverb-soaked pop.',
    color: '#148a78',
    counts: { tracks: 0, albums: 0, artists: 0 },
    createdAt: new Date('2026-09-01T10:00:00.000Z'),
    updatedAt: new Date('2026-09-01T10:00:00.000Z'),
    ...overrides,
  }
}
