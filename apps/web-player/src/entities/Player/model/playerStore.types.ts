import type { ApiTrack } from '@shared/api/track'

type TrackDirection = 'next' | 'prev'
export type PlayerTrack = ApiTrack
export type RepeatMode = 'off' | 'all' | 'one'

export type QueuedTrack = {
  queueId: string
  track: PlayerTrack
}

/** Where the audio element is; progress is derived when the duration is known. */
type PlaybackTimeInput = {
  currentTime: number
  duration: number
}

type PlayPlaylistInput = {
  currentPlaylistId: string | null
  currentPlaylistName: string | null
  startTrack: PlayerTrack
  startTrackIndex?: number
  tracks: PlayerTrack[]
}

/** Tracks that continue the current list, under a new context (radio, autoplay). */
export type ContinuePlaylistInput = {
  currentPlaylistId: string
  currentPlaylistName: string
  tracks: PlayerTrack[]
}

export type PlayerState = PlayerSnapshot & {
  addToQueue: (track: PlayerTrack) => void
  advanceOnTrackEnd: () => void
  changeTrack: (direction: TrackDirection) => void
  clearQueue: () => void
  continuePlaylist: (input: ContinuePlaylistInput) => void
  cycleRepeatMode: () => void
  pause: () => void
  play: (track: PlayerTrack) => void
  playNext: (track: PlayerTrack) => void
  playPlaylist: (input: PlayPlaylistInput) => void
  removeFromQueue: (queueId: string) => void
  reset: () => void
  restorePlayerSession: (session: Partial<PlayerSnapshot>) => void
  setCurrentPlaylistName: (name: string | null) => void
  setCurrentTime: (currentTime: number) => void
  setDuration: (duration: number) => void
  setIsPlaying: (isPlaying: boolean) => void
  setPlaybackTime: (input: PlaybackTimeInput) => void
  setPlaylistTracks: (playlist: PlayerTrack[]) => void
  setRepeatMode: (repeatMode: RepeatMode) => void
  setShuffleEnabled: (isShuffled: boolean) => void
  setVolume: (volume: number) => void
  togglePlay: () => void
}

export type PlayerSnapshot = {
  currentPlaylistId: string | null
  currentPlaylistName: string | null
  /** Queue item currently playing; null means the track comes from its playlist context. */
  currentQueueId: string | null
  currentTime: number
  currentTrack: PlayerTrack | null
  currentTrackIndex: number
  duration: number
  isPlaying: boolean
  isShuffled: boolean
  /** Changes for every track transition, including queued copies of the same track. */
  playbackSequence: number
  playlist: PlayerTrack[]
  progress: number
  queue: QueuedTrack[]
  repeatMode: RepeatMode
  volume: number
}
