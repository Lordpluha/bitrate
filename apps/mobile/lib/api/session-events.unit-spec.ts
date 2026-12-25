import { sessionEvents } from './session-events'

describe('sessionEvents', () => {
  it('notifies every subscribed listener of an expired session', () => {
    const first = jest.fn()
    const second = jest.fn()
    const unsubscribeFirst = sessionEvents.onExpired(first)
    const unsubscribeSecond = sessionEvents.onExpired(second)

    sessionEvents.emitExpired()
    unsubscribeFirst()
    unsubscribeSecond()

    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('stops notifying a listener after it unsubscribes', () => {
    const listener = jest.fn()
    const unsubscribe = sessionEvents.onExpired(listener)

    unsubscribe()
    sessionEvents.emitExpired()

    expect(listener).not.toHaveBeenCalled()
  })
})
