import type { RemoteCommand } from './audio-engine'
import { bindMediaSession } from './bind-media-session'

type Handlers = Map<MediaSessionAction, MediaSessionActionHandler | null>

const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')

function setNavigator(value: object | undefined): void {
  Object.defineProperty(globalThis, 'navigator', { value, configurable: true, writable: true })
}

function stubMediaSession(): Handlers {
  const handlers: Handlers = new Map()
  const setActionHandler = (action: MediaSessionAction, handler: MediaSessionActionHandler | null): void => {
    handlers.set(action, handler)
  }
  setNavigator({ mediaSession: { setActionHandler } })
  return handlers
}

function trigger(handlers: Handlers, details: MediaSessionActionDetails): void {
  const handler = handlers.get(details.action)
  if (!handler) throw new Error(`no handler for ${details.action}`)
  handler(details)
}

describe('bindMediaSession', () => {
  afterEach(() => {
    if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator)
    else Reflect.deleteProperty(globalThis, 'navigator')
  })

  it('does nothing without a navigator', () => {
    setNavigator(undefined)
    expect(() => bindMediaSession(jest.fn())).not.toThrow()
  })

  it('does nothing in a browser without the Media Session API', () => {
    setNavigator({})
    expect(() => bindMediaSession(jest.fn())).not.toThrow()
  })

  it.each<[MediaSessionAction, RemoteCommand]>([
    ['play', { type: 'play' }],
    ['pause', { type: 'pause' }],
    ['nexttrack', { type: 'next' }],
    ['previoustrack', { type: 'previous' }],
  ])('forwards the %s media key as a remote command', (action, command) => {
    const handlers = stubMediaSession()
    const onCommand = jest.fn()
    bindMediaSession(onCommand)
    trigger(handlers, { action })
    expect(onCommand).toHaveBeenCalledTimes(1)
    expect(onCommand).toHaveBeenCalledWith(command)
  })

  it('forwards a seek with its target position', () => {
    const handlers = stubMediaSession()
    const onCommand = jest.fn()
    bindMediaSession(onCommand)
    trigger(handlers, { action: 'seekto', seekTime: 42 })
    expect(onCommand).toHaveBeenCalledWith({ type: 'seek', positionSec: 42 })
  })

  it('ignores a seek without a target position', () => {
    const handlers = stubMediaSession()
    const onCommand = jest.fn()
    bindMediaSession(onCommand)
    trigger(handlers, { action: 'seekto' })
    expect(onCommand).not.toHaveBeenCalled()
  })
})
