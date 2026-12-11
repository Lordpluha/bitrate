import type { Playlist } from '@domain/playlist'

/** A live public playlist owned by a listener. */
export function playlist(overrides: Partial<Playlist> = {}): Playlist {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    title: 'Night Drive',
    ownerId: '9f2504e0-4f89-41d3-9a0c-0305e82c3302',
    ownerUsername: 'listener',
    isPublic: true,
    followersCount: 3,
    trackCount: 2,
    takenDownAt: null,
    createdAt: new Date('2026-09-01T09:59:00.000Z'),
    updatedAt: new Date('2026-09-01T09:59:00.000Z'),
    ...overrides,
  }
}
