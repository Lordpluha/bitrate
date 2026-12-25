import type { AudioEngine, EngineEvents, EngineState } from './audio-engine'

class MockAudio {
  src = 'https://cdn.test/previous.mp3'
  currentTime = 0
  readonly listeners = new Map<string, () => void>()
  readonly addEventListener = jest.fn((type: string, listener: () => void) => {
    this.listeners.set(type, listener)
  })
  readonly load = jest.fn()
  readonly play = jest.fn(async () => undefined)
  readonly pause = jest.fn()
  readonly removeAttribute = jest.fn()

  emit(type: string): void {
    this.listeners.get(type)?.()
  }
}

class StubMediaMetadata {
  readonly title: string
  readonly artist: string
  readonly artwork: readonly MediaImage[]

  constructor(init: MediaMetadataInit) {
    this.title = init.title ?? ''
    this.artist = init.artist ?? ''
    this.artwork = init.artwork ?? []
  }
}

let mockAudio = new MockAudio()
const mockBindMediaSession = jest.fn()

jest.mock('./web-audio', () => ({ webAudio: () => mockAudio }))
jest.mock('./bind-media-session', () => ({
  bindMediaSession: (onCommand: unknown) => mockBindMediaSession(onCommand),
}))

const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
const track = {
  id: 't1',
  url: 'https://cdn.test/t1.mp3',
  title: 'Song',
  artist: 'Band',
  artworkUrl: 'https://cdn.test/t1.jpg',
  durationSec: 180,
}

function loadEngine(): AudioEngine {
  const loaded: { engine?: AudioEngine } = {}
  jest.isolateModules(() => {
    loaded.engine = jest.requireActual<typeof import('./index.web')>('./index.web').audioEngine
  })
  if (!loaded.engine) throw new Error('engine did not load')
  return loaded.engine
}

function setNavigator(value: object): void {
  Object.defineProperty(globalThis, 'navigator', { value, configurable: true, writable: true })
}

function makeEvents(): EngineEvents {
  return { onStateChange: jest.fn(), onRemoteCommand: jest.fn() }
}

describe('web audioEngine', () => {
  beforeEach(() => {
    mockAudio = new MockAudio()
    mockBindMediaSession.mockClear()
    Object.defineProperty(globalThis, 'MediaMetadata', { value: StubMediaMetadata, configurable: true })
  })

  afterEach(() => {
    if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator)
    else Reflect.deleteProperty(globalThis, 'navigator')
    Reflect.deleteProperty(globalThis, 'MediaMetadata')
  })

  it.each<[string, EngineState]>([
    ['playing', 'playing'],
    ['pause', 'paused'],
    ['waiting', 'buffering'],
    ['ended', 'ended'],
    ['error', 'error'],
  ])('reports the %s audio event as %s after setup', async (type, state) => {
    const events = makeEvents()
    await loadEngine().setup(events)
    mockAudio.emit(type)
    expect(events.onStateChange).toHaveBeenCalledWith(state)
  })

  it('binds media keys to the remote command handler', async () => {
    const events = makeEvents()
    await loadEngine().setup(events)
    expect(mockBindMediaSession).toHaveBeenCalledWith(events.onRemoteCommand)
  })

  it('binds events only once across repeated setup', async () => {
    const engine = loadEngine()
    await engine.setup(makeEvents())
    await engine.setup(makeEvents())
    expect(mockBindMediaSession).toHaveBeenCalledTimes(1)
    expect(mockAudio.addEventListener).toHaveBeenCalledTimes(5)
  })

  it('loads the track and publishes its metadata to the Media Session', async () => {
    const mediaSession: { metadata: StubMediaMetadata | null } = { metadata: null }
    setNavigator({ mediaSession })
    await loadEngine().load(track)
    expect(mockAudio.src).toBe(track.url)
    expect(mockAudio.load).toHaveBeenCalledTimes(1)
    expect(mediaSession.metadata).toEqual({ title: 'Song', artist: 'Band', artwork: [{ src: track.artworkUrl }] })
  })

  it('publishes no artwork for a track without one', async () => {
    const mediaSession: { metadata: StubMediaMetadata | null } = { metadata: null }
    setNavigator({ mediaSession })
    await loadEngine().load({ ...track, artworkUrl: null })
    expect(mediaSession.metadata?.artwork).toEqual([])
  })

  it('loads the track in a browser without the Media Session API', async () => {
    setNavigator({})
    await expect(loadEngine().load(track)).resolves.toBeUndefined()
    expect(mockAudio.src).toBe(track.url)
  })

  it('plays and pauses the shared element', async () => {
    const engine = loadEngine()
    await engine.play()
    await engine.pause()
    expect(mockAudio.play).toHaveBeenCalledTimes(1)
    expect(mockAudio.pause).toHaveBeenCalledTimes(1)
  })

  it('seeks and reports the playback position', async () => {
    const engine = loadEngine()
    await engine.seekTo(37)
    await expect(engine.getPosition()).resolves.toBe(37)
  })

  it('stops by pausing and unloading the source', async () => {
    await loadEngine().stop()
    expect(mockAudio.pause).toHaveBeenCalledTimes(1)
    expect(mockAudio.removeAttribute).toHaveBeenCalledWith('src')
    expect(mockAudio.load).toHaveBeenCalledTimes(1)
  })
})
