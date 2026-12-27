import { audioEngine } from './engine'
import { openStream } from './open-stream'
import { deferred, flush, queue, track } from './player-store.fixture'
import { usePlayerStore } from './player-store'

jest.mock('./engine', () => ({
  audioEngine: {
    setup: jest.fn(),
    load: jest.fn().mockResolvedValue(undefined),
    play: jest.fn().mockResolvedValue(undefined),
    pause: jest.fn().mockResolvedValue(undefined),
    seekTo: jest.fn().mockResolvedValue(undefined),
    stop: jest.fn().mockResolvedValue(undefined),
    getPosition: jest.fn().mockResolvedValue(0),
  },
}))
jest.mock('./open-stream', () => ({ openStream: jest.fn() }))

type Stream = Awaited<ReturnType<typeof openStream>>

const openStreamMock = jest.mocked(openStream)
const engine = jest.mocked(audioEngine)
const store = () => usePlayerStore.getState()
const stream = (id: string): Stream => ({ url: `https://api.test/${id}`, durationSec: 180 })
const play = (startIndex: number, tracks = queue) =>
  store().playQueue({ tracks, startIndex, source: { kind: 'feed' } })

describe('player store lifecycle', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    openStreamMock.mockImplementation(async (id) => stream(id))
    store().stop()
  })

  it('starts with an empty idle session', async () => {
    await jest.isolateModulesAsync(async () => {
      const fresh = jest.requireActual<typeof import('./player-store')>('./player-store').usePlayerStore.getState()

      expect(fresh.queue).toEqual([])
      expect(fresh.current()).toBeNull()
      expect(fresh.status).toBe('idle')
    })
  })

  it('clears the session and stops the engine', async () => {
    play(1)
    await flush()
    jest.clearAllMocks()
    store().stop()

    expect(store()).toMatchObject({ queue: [], index: 0, source: null, status: 'idle', error: null })
    expect(engine.stop).toHaveBeenCalledTimes(1)
  })

  it('never starts a load that was stopped, even after a new selection', async () => {
    const first = deferred<Stream>()
    openStreamMock.mockReturnValueOnce(first.promise)
    play(0)
    store().stop()
    play(2)
    await flush()
    first.resolve(stream('1'))
    await flush()

    expect(engine.load).toHaveBeenCalledTimes(1)
    expect(engine.load).toHaveBeenCalledWith(expect.objectContaining({ id: '3' }))
  })

  it('passes the artist name, or an empty one when unknown', async () => {
    play(0, [track('1'), track('2', null)])
    await flush()
    store().next()
    await flush()

    expect(engine.load).toHaveBeenNthCalledWith(1, expect.objectContaining({ artist: 'nova' }))
    expect(engine.load).toHaveBeenNthCalledWith(2, expect.objectContaining({ artist: '' }))
  })

  it('does not play a track whose engine load a newer selection overtook', async () => {
    const firstLoad = deferred<void>()
    engine.load.mockReturnValueOnce(firstLoad.promise)
    play(0)
    await flush()
    play(2)
    await flush()
    firstLoad.resolve()
    await flush()

    expect(engine.play).toHaveBeenCalledTimes(1)
  })

  it('ignores a failure from a load a newer selection replaced', async () => {
    const first = deferred<Stream>()
    openStreamMock.mockReturnValueOnce(first.promise)
    play(0)
    play(2)
    await flush()
    first.reject(new Error('boom'))
    await flush()

    expect(store().status).not.toBe('error')
    expect(store().error).toBeNull()
  })

  it('ignores an empty queue and keeps the current session', async () => {
    play(1)
    await flush()
    store().playQueue({ tracks: [], startIndex: 0, source: { kind: 'album', id: 'x' } })

    expect(store().queue).toHaveLength(3)
    expect(store().source).toEqual({ kind: 'feed' })
  })

  it('clamps a start index past the end to the last track', async () => {
    play(10)
    await flush()

    expect(engine.load).toHaveBeenCalledWith(expect.objectContaining({ id: '3' }))
    expect(store().index).toBe(2)
  })

  it('moves to the next track when one ends mid-queue', async () => {
    play(1)
    await flush()
    store().handleTrackEnded()
    await flush()

    expect(openStreamMock).toHaveBeenLastCalledWith('3')
    expect(store().index).toBe(2)
  })

  describe('handleEngineState', () => {
    it('treats "ended" as the end of the track', async () => {
      play(0)
      await flush()
      store().handleEngineState('ended')
      await flush()

      expect(store().index).toBe(1)
      expect(openStreamMock).toHaveBeenLastCalledWith('2')
    })

    it('records an engine error', async () => {
      play(0)
      await flush()
      store().handleEngineState('error')

      expect(store()).toMatchObject({ status: 'error', error: 'failed' })
    })

    it('mirrors other states while a session is active', async () => {
      play(0)
      await flush()
      jest.clearAllMocks()
      store().handleEngineState('playing')
      await flush()

      expect(store().status).toBe('playing')
      expect(openStreamMock).not.toHaveBeenCalled()
    })

    it('stays idle when no session is active', () => {
      store().handleEngineState('playing')

      expect(store().status).toBe('idle')
    })
  })
})
