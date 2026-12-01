/** How a found listener relates to the one searching; it picks the row's action. */
export type Relation = 'self' | 'friend' | 'requested' | 'none'

export type Circle = {
  meId: string | null
  friendIds: ReadonlySet<string>
  /** People the listener has already sent a request to. */
  requestedIds: ReadonlySet<string>
}

/** Self, a friend already, waiting on a sent request, or someone to add. */
export const relationTo = (userId: string, { meId, friendIds, requestedIds }: Circle): Relation => {
  if (userId === meId) return 'self'
  if (friendIds.has(userId)) return 'friend'
  return requestedIds.has(userId) ? 'requested' : 'none'
}
