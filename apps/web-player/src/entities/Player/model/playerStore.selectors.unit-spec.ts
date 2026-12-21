import { beforeEach, describe, expect, it } from 'vitest'
import { resetAllStores } from '@/shared/store'
import { first, startPlaylist } from './__tests__/playerTracks.fixtures'
import {
  selectCurrentPlaylistName,
  selectCurrentQueueId,
  selectCurrentTrackIndex,
  usePlayerStore,
} from './playerStore'

const store = () => usePlayerStore.getState()

describe('player store selectors', () => {
  beforeEach(() => {
    store().reset()
  })

  it('read the cursor, playlist name and playing queue item', () => {
    startPlaylist()
    usePlayerStore.setState({
      currentQueueId: 'q-current',
      currentTrackIndex: 1,
    })

    expect(selectCurrentTrackIndex(store())).toBe(1)
    expect(selectCurrentPlaylistName(store())).toBe('Playlist')
    expect(selectCurrentQueueId(store())).toBe('q-current')
  })
})

describe('player store auth reset', () => {
  it('clears the session when every auth-bound store resets', () => {
    store().play(first)

    resetAllStores()

    expect(store()).toMatchObject({
      currentTrack: null,
      currentTrackIndex: -1,
      isPlaying: false,
    })
  })
})
