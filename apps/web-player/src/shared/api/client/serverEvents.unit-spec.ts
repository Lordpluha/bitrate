import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { subscribeServerEvents } from './serverEvents'

const { refreshToken } = vi.hoisted(() => ({
  refreshToken: vi.fn(() => Promise.resolve(true)),
}))
vi.mock('@/shared/api/client/fetchClient', () => ({ refreshToken }))

/** Minimal stand-in for the browser's EventSource. */
class FakeEventSource {
  static readonly CLOSED = 2
  static instances: FakeEventSource[] = []
  readonly listeners = new Map<string, (event: MessageEvent<unknown>) => void>()
  readyState = 0
  onopen: (() => void) | null = null
  onerror: (() => void) | null = null
  close = vi.fn()

  constructor(
    readonly url: string,
    readonly init?: { withCredentials?: boolean },
  ) {
    FakeEventSource.instances.push(this)
  }

  addEventListener(
    name: string,
    listener: (event: MessageEvent<unknown>) => void,
  ) {
    this.listeners.set(name, listener)
  }

  emit(name: string, data: string) {
    this.listeners.get(name)?.(new MessageEvent(name, { data }))
  }

  refuse() {
    this.readyState = FakeEventSource.CLOSED
    this.onerror?.()
  }
}

describe('subscribeServerEvents', () => {
  beforeEach(() => {
    FakeEventSource.instances = []
    refreshToken.mockClear()
    vi.useFakeTimers()
    vi.stubGlobal('EventSource', FakeEventSource)
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('opens the stream with the session cookie and hands each event its JSON', () => {
    const ready = vi.fn()
    subscribeServerEvents({
      path: '/api/v1/me/notifications/stream',
      handlers: { ready },
    })
    const source = FakeEventSource.instances[0]

    source?.emit('ready', '{"unreadCount":3}')

    expect(source?.url).toMatch(/\/api\/v1\/me\/notifications\/stream$/)
    expect(source?.init).toEqual({ withCredentials: true })
    expect(ready).toHaveBeenCalledWith({ unreadCount: 3 })
  })

  it('skips an event whose data is not JSON', () => {
    const ready = vi.fn()
    subscribeServerEvents({ path: '/s', handlers: { ready } })

    FakeEventSource.instances[0]?.emit('ready', 'oops')

    expect(ready).not.toHaveBeenCalled()
  })

  it('refreshes the session and reopens a refused stream after a delay', async () => {
    subscribeServerEvents({ path: '/s', handlers: {} })

    FakeEventSource.instances[0]?.refuse()
    await vi.advanceTimersByTimeAsync(5_000)

    expect(refreshToken).toHaveBeenCalledTimes(1)
    expect(FakeEventSource.instances).toHaveLength(2)
  })

  it('leaves the browser to reconnect a stream that only dropped', async () => {
    subscribeServerEvents({ path: '/s', handlers: {} })

    FakeEventSource.instances[0]?.onerror?.()
    await vi.advanceTimersByTimeAsync(60_000)

    expect(FakeEventSource.instances).toHaveLength(1)
  })

  it('closes the stream and cancels a pending reopen when unsubscribed', async () => {
    const stop = subscribeServerEvents({ path: '/s', handlers: {} })
    FakeEventSource.instances[0]?.refuse()

    stop()
    await vi.advanceTimersByTimeAsync(60_000)

    expect(FakeEventSource.instances[0]?.close).toHaveBeenCalled()
    expect(FakeEventSource.instances).toHaveLength(1)
  })
})
