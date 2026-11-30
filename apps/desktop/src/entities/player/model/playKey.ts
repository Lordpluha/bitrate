/**
 * The element keys each play, not each track: the same track played twice is two plays. The
 * key of what plays next is the one that becomes current after advancing, so the element can
 * switch straight to the media it prefetched.
 */
export const playKey = (sequence: number, trackId: string) => `${sequence}:${trackId}`
