/** An artist credit as the player shows it under a title. */
export type PlayerArtist = {
  id: string
  name: string
  username: string | null
}

/** One playable track, flattened from whichever API shape it came from. */
export type PlayerTrack = {
  id: string
  title: string
  artists: PlayerArtist[]
  /** Already a displayable URL (see `mediaUrl`), or `null` for the placeholder. */
  coverUrl: string | null
  duration: number
  albumId: string | null
}

/** Where a queue came from, so the screen that started it can show "playing" on its button. */
export type PlaybackContext = {
  kind: 'album' | 'playlist' | 'artist' | 'liked' | 'search' | 'queue' | 'other'
  id: string | null
  name: string | null
}

/** Mirrors the element's repeat control. */
export type RepeatMode = 'off' | 'all' | 'one'
