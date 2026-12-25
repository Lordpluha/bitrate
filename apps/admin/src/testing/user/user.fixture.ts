import type { User } from '@domain/user'

/** An active listener who has not verified their email. */
export function user(overrides: Partial<User> = {}): User {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    username: 'listener',
    email: 'listener@example.com',
    emailVerifiedAt: null,
    createdAt: new Date('2026-09-01T09:59:00.000Z'),
    deactivatedAt: null,
    ...overrides,
  }
}
