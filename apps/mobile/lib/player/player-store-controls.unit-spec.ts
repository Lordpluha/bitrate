import { audioEngine } from './engine'
import { openStream } from './open-stream'
import { flush, queue } from './player-store.fixture'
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

const openStreamMock = jest.mocked(openStream)
const engine = jest.mocked(audioEngine)
const store = () => usePlayerStore.getState()

async function startAt(startIndex: number) {
  store().playQueue({ tracks: queue, startIndex, source: { kind: 'feed' } })
  await flush()
  jest.clearAllMocks()
}

describe('player store controls', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    openStreamMock.mockImplementation(async (id) => ({ url: `https://api.test/${id}`, durationSec: 180 }))
    store().stop()
  })

  describe('togglePlay', () => {
    it.each(['playing', 'buffering'] as const)('pauses while %s', async (state) => {
      await startAt(0)
      store().handleEngineState(state)
      await store().togglePlay()

      expect(engine.pause).toHaveBeenCalledTimes(1)
      expect(engine.play).not.toHaveBeenCalled()
      expect(openStreamMock).not.toHaveBeenCalled()
    })

    it('resumes when paused', async () => {
      await startAt(0)
      store().handleEngineState('paused')
      await store().togglePlay()

      expect(engine.play).toHaveBeenCalledTimes(1)
      expect(engine.pause).not.toHaveBeenCalled()
      expect(openStreamMock).not.toHaveBeenCalled()
    })

    it('retries the current track after an error', async () => {
      await startAt(1)
      store().handleEngineState('error')
      await store().togglePlay()

      expect(openStreamMock).toHaveBeenCalledWith('2')
      expect(engine.pause).not.toHaveBeenCalled()
    })

    it('does nothing while a track is loading', async () => {
      openStreamMock.mockImplementation(() => new Promise(() => undefined))
      store().playQueue({ tracks: queue, startIndex: 0, source: { kind: 'feed' } })
      jest.clearAllMocks()
      await store().togglePlay()

      expect(engine.pause).not.toHaveBeenCalled()
      expect(engine.play).not.toHaveBeenCalled()
      expect(openStreamMock).not.toHaveBeenCalled()
    })

    it('does not start loading after an error once the queue is empty', () => {
      store().handleEngineState('error')
      void store().togglePlay()

      expect(store().status).toBe('error')
      expect(store().error).toBe('failed')
    })
  })

  describe('next', () => {
    it('loads the following track', async () => {
      await startAt(0)
      store().next()
      await flush()

      expect(openStreamMock).toHaveBeenCalledWith('2')
      expect(store().index).toBe(1)
    })

    it('stays on the last track', async () => {
      await startAt(2)
      store().next()
      await flush()

      expect(openStreamMock).not.toHaveBeenCalled()
      expect(store().index).toBe(2)
    })
  })

  describe('previous', () => {
    it('goes back a track at exactly the restart threshold', async () => {
      await startAt(1)
      engine.getPosition.mockResolvedValueOnce(3)
      await store().previous()

      expect(openStreamMock).toHaveBeenCalledWith('1')
      expect(engine.seekTo).not.toHaveBeenCalled()
      expect(store().index).toBe(0)
    })

    it('goes back from the last track to the one before it', async () => {
      await startAt(2)
      await store().previous()

      expect(openStreamMock).toHaveBeenCalledWith('2')
      expect(engine.seekTo).not.toHaveBeenCalled()
    })

    it('restarts the first track instead of going back', async () => {
      await startAt(0)
      await store().previous()

      expect(engine.seekTo).toHaveBeenCalledWith(0)
      expect(openStreamMock).not.toHaveBeenCalled()
    })
  })

  it('seeks the engine to the requested position', async () => {
    await store().seekTo(42)

    expect(engine.seekTo).toHaveBeenCalledWith(42)
  })
})
