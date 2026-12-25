import { audioEngine } from '@/lib/player/engine'
import type { EngineEvents, RemoteCommand } from '@/lib/player/engine/audio-engine'

import { usePlayerEngine } from './use-player-engine'

type RecordedEffect = { run: () => void; deps: readonly unknown[] | undefined }

const mockEffects: RecordedEffect[] = []

jest.mock('react', () => ({
  ...jest.requireActual<typeof import('react')>('react'),
  useEffect: (run: () => void, deps?: readonly unknown[]) => {
    mockEffects.push({ run, deps })
  },
}))
jest.mock('@/lib/player/engine', () => ({ audioEngine: { setup: jest.fn().mockResolvedValue(undefined) } }))
jest.mock('@/lib/player/player-store', () => ({ usePlayerStore: { getState: () => mockPlayer } }))

type FakePlayer = {
  status: 'idle' | 'loading' | 'buffering' | 'playing' | 'paused' | 'error'
  seekTo: jest.Mock
  next: jest.Mock
  previous: jest.Mock
  togglePlay: jest.Mock
  handleEngineState: jest.Mock
}

const setup = jest.mocked(audioEngine.setup)
let mockPlayer: FakePlayer

function mountAndGetEvents(): EngineEvents {
  usePlayerEngine()
  for (const effect of mockEffects) effect.run()
  const events = setup.mock.calls[0]?.[0]
  if (!events) throw new Error('audio engine was not set up')
  return events
}

function sendCommand(command: RemoteCommand, status: FakePlayer['status'] = 'paused'): void {
  mockPlayer.status = status
  mountAndGetEvents().onRemoteCommand(command)
}

describe('usePlayerEngine', () => {
  beforeEach(() => {
    mockEffects.length = 0
    jest.clearAllMocks()
    mockPlayer = {
      status: 'paused',
      seekTo: jest.fn().mockResolvedValue(undefined),
      next: jest.fn(),
      previous: jest.fn().mockResolvedValue(undefined),
      togglePlay: jest.fn().mockResolvedValue(undefined),
      handleEngineState: jest.fn(),
    }
  })

  it('sets the audio engine up once per mount', () => {
    usePlayerEngine()

    expect(mockEffects).toHaveLength(1)
    expect(mockEffects[0]?.deps).toEqual([])
    expect(setup).not.toHaveBeenCalled()

    mockEffects[0]?.run()
    expect(setup).toHaveBeenCalledTimes(1)
  })

  it('forwards engine state changes to the player store', () => {
    mountAndGetEvents().onStateChange('buffering')

    expect(mockPlayer.handleEngineState).toHaveBeenCalledWith('buffering')
  })

  it('seeks to the position a remote seek asks for, and does nothing else', () => {
    sendCommand({ type: 'seek', positionSec: 42 })

    expect(mockPlayer.seekTo).toHaveBeenCalledWith(42)
    expect(mockPlayer.next).not.toHaveBeenCalled()
    expect(mockPlayer.previous).not.toHaveBeenCalled()
    expect(mockPlayer.togglePlay).not.toHaveBeenCalled()
  })

  it('skips to the next track on a remote next', () => {
    sendCommand({ type: 'next' })

    expect(mockPlayer.next).toHaveBeenCalledTimes(1)
    expect(mockPlayer.seekTo).not.toHaveBeenCalled()
    expect(mockPlayer.previous).not.toHaveBeenCalled()
    expect(mockPlayer.togglePlay).not.toHaveBeenCalled()
  })

  it('goes back on a remote previous', () => {
    sendCommand({ type: 'previous' })

    expect(mockPlayer.previous).toHaveBeenCalledTimes(1)
    expect(mockPlayer.seekTo).not.toHaveBeenCalled()
    expect(mockPlayer.next).not.toHaveBeenCalled()
    expect(mockPlayer.togglePlay).not.toHaveBeenCalled()
  })

  it.each([
    ['play', 'paused'],
    ['play', 'idle'],
    ['pause', 'playing'],
    ['pause', 'buffering'],
  ] as const)('toggles playback on a remote %s while %s', (type, status) => {
    sendCommand({ type }, status)

    expect(mockPlayer.togglePlay).toHaveBeenCalledTimes(1)
    expect(mockPlayer.seekTo).not.toHaveBeenCalled()
  })

  it.each([
    ['play', 'playing'],
    ['play', 'buffering'],
    ['pause', 'paused'],
    ['pause', 'idle'],
  ] as const)('leaves playback alone on a remote %s while already %s', (type, status) => {
    sendCommand({ type }, status)

    expect(mockPlayer.togglePlay).not.toHaveBeenCalled()
  })
})
