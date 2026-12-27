/** Cache key of a listener's personal list in `NS.RECOMMENDATIONS`. */
export const personalListKey = (userId: string, limit: number) => `co-listening:${userId}:${limit}`

/** Cache key of a listener's home feed in `NS.RECOMMENDATIONS`. */
export const feedKey = (engine: 'genre' | 'co-listening', userId: string, hideExplicit: boolean) =>
  `feed:${engine}:${userId}:${hideExplicit ? 'clean' : 'all'}`

/** Feed size used for "Made For You". */
export const FEED_TRACKS = 20

/** Every cached list that changes when the listener's taste does. */
export const personalCacheKeys = (userId: string) => [
  personalListKey(userId, FEED_TRACKS),
  feedKey('co-listening', userId, true),
  feedKey('co-listening', userId, false),
]
