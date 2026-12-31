import type { RemoteCommand } from './audio-engine'

type Listener = (payload: { position?: number }) => void
type ServiceFactory = () => () => Promise<void>
type RegisterRemoteControls = (next: (command: RemoteCommand) => void) => void

const mockListeners = new Map<string, Listener>()
const mockServices: ServiceFactory[] = []

jest.mock('react-native-track-player', () => ({
  __esModule: true,
  Event: {
    RemotePlay: 'remote-play',
    RemotePause: 'remote-pause',
    RemoteNext: 'remote-next',
    RemotePrevious: 'remote-previous',
    RemoteSeek: 'remote-seek',
  },
  default: {
    registerPlaybackService: (factory: () => () => Promise<void>) => {
      mockServices.push(factory)
    },
    addEventListener: (event: string, listener: (payload: { position?: number }) => void) => {
      mockListeners.set(event, listener)
    },
  },
}))

/** Loads a fresh module (no handler registered yet) and starts its playback service. */
async function startService(): Promise<RegisterRemoteControls> {
  const loaded: { register?: RegisterRemoteControls } = {}
  jest.isolateModules(() => {
    loaded.register =
      jest.requireActual<typeof import('./register-remote-controls')>('./register-remote-controls').registerRemoteControls
  })
  const service = mockServices.at(-1)
  if (!loaded.register || !service) throw new Error('playback service was not registered')
  await service()()
  return loaded.register
}

function emit(event: string, payload: { position?: number } = {}): void {
  const listener = mockListeners.get(event)
  if (!listener) throw new Error(`no listener for ${event}`)
  listener(payload)
}

describe('registerRemoteControls', () => {
  afterEach(() => {
    mockListeners.clear()
    mockServices.length = 0
  })

  it.each<[string, RemoteCommand]>([
    ['remote-play', { type: 'play' }],
    ['remote-pause', { type: 'pause' }],
    ['remote-next', { type: 'next' }],
    ['remote-previous', { type: 'previous' }],
  ])('forwards the %s event to the registered handler', async (event, command) => {
    const register = await startService()
    const onCommand = jest.fn()
    register(onCommand)
    emit(event)
    expect(onCommand).toHaveBeenCalledTimes(1)
    expect(onCommand).toHaveBeenCalledWith(command)
  })

  it('forwards a remote seek with its target position', async () => {
    const register = await startService()
    const onCommand = jest.fn()
    register(onCommand)
    emit('remote-seek', { position: 42 })
    expect(onCommand).toHaveBeenCalledWith({ type: 'seek', positionSec: 42 })
  })

  it.each(['remote-play', 'remote-pause', 'remote-next', 'remote-previous', 'remote-seek'])(
    'ignores %s before the app registers a handler',
    async (event) => {
      await startService()
      expect(() => emit(event, { position: 1 })).not.toThrow()
    },
  )

  it('routes later events to the most recently registered handler', async () => {
    const register = await startService()
    const first = jest.fn()
    const second = jest.fn()
    register(first)
    register(second)
    emit('remote-play')
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledWith({ type: 'play' })
  })
})
