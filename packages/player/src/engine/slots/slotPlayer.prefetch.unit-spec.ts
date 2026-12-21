import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  dispatch,
  farFromEnd,
  nearEnd,
  setup,
  settle,
  source,
} from './__tests__/slotPlayer.fixture'

const T2_URL = 'https://api.test/tracks/t2/cmaf/128'
const T3_URL = 'https://api.test/tracks/t3/cmaf/128'

/** `k1` heard near its end with `k2` prefetched into the standby element. */
const prefetched = async () => {
  const ctx = setup()
  ctx.player.setSource(source('k1', 't1'))
  ctx.player.setNext(source('k2', 't2'))
  await settle()
  nearEnd(ctx.media[0])
  dispatch(ctx.media[0], 'progress')
  await settle()
  expect(ctx.media[1].getAttribute('src')).toBe(T2_URL)
  return ctx
}

/** Prefetching the next play into the standby element and switching over to it. */
describe('SlotPlayer prefetch', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('reports the next play once it is set', () => {
    const ctx = setup()
    ctx.player.setSource(source('k1'))
    ctx.handlers.onStateChange.mockClear()

    ctx.player.setNext(source('k2'))

    expect(ctx.handlers.onStateChange).toHaveBeenCalledOnce()
  })

  it('prefetches at once when the next play is set near the end', async () => {
    const ctx = setup()
    ctx.player.setSource(source('k1', 't1'))
    await settle()
    nearEnd(ctx.media[0])

    ctx.player.setNext(source('k2', 't2'))
    await settle()

    expect(ctx.media[1].getAttribute('src')).toBe(T2_URL)
  })

  it('does not prefetch a next play under the same key as the current one', async () => {
    const ctx = setup()
    ctx.player.setSource(source('k1', 't1'))
    await settle()
    nearEnd(ctx.media[0])

    ctx.player.setNext(source('k1', 't1'))
    await settle()

    expect(ctx.media[1].getAttribute('src')).toBeNull()
  })

  it('ignores progress of the standby element', async () => {
    const ctx = setup()
    ctx.player.setSource(source('k1', 't1'))
    ctx.player.setNext(source('k2', 't2'))
    await settle()
    nearEnd(ctx.media[1])

    dispatch(ctx.media[1], 'progress')
    await settle()

    expect(ctx.media[1].getAttribute('src')).toBeNull()
  })

  it.each([
    ['set directly', false],
    ['set from progress', true],
  ])(
    'does not resume a prefetched play %s from where it was saved',
    async (_label, fromProgress) => {
      const ctx = setup()
      ctx.player.setSource(source('k1', 't1'))
      await settle()
      if (fromProgress) farFromEnd(ctx.media[0])
      else nearEnd(ctx.media[0])
      ctx.player.setNext({ ...source('k2', 't2'), startTime: 50 })
      if (fromProgress) {
        nearEnd(ctx.media[0])
        dispatch(ctx.media[0], 'progress')
      }
      await settle()
      expect(ctx.media[1].getAttribute('src')).toBe(T2_URL)

      ctx.media[1].setTiming({ duration: 200 })
      dispatch(ctx.media[1], 'loadedmetadata')

      expect(ctx.media[1].currentTime).toBe(0)
    },
  )

  it('empties the standby element once the next play is cleared', async () => {
    const ctx = await prefetched()

    ctx.player.setNext(null)

    expect(ctx.media[1].getAttribute('src')).toBeNull()
  })

  it('empties both elements once the source is cleared', async () => {
    const ctx = await prefetched()

    ctx.player.setSource(null)

    expect(ctx.media.map((media) => media.getAttribute('src'))).toEqual([null, null])
  })

  it('empties the element left behind when nothing follows the switch', async () => {
    const ctx = await prefetched()

    ctx.player.setSource(source('k2', 't2'))

    expect(ctx.media[0].getAttribute('src')).toBeNull()
  })

  it('prefetches the play after next into the element left behind', async () => {
    const ctx = await prefetched()
    farFromEnd(ctx.media[0])
    ctx.player.setNext(source('k3', 't3'))
    ctx.player.setSource(source('k2', 't2'))
    expect(ctx.media[0].getAttribute('src')).not.toBe(T3_URL)

    nearEnd(ctx.media[1])
    dispatch(ctx.media[1], 'progress')
    await settle()

    expect(ctx.media[0].getAttribute('src')).toBe(T3_URL)
  })

  it('follows the switched-to element for the end of the play', async () => {
    const ctx = await prefetched()
    ctx.player.setSource(source('k2', 't2'))

    dispatch(ctx.media[1], 'ended')
    dispatch(ctx.media[0], 'ended')

    expect(ctx.handlers.onEnded).toHaveBeenCalledOnce()
    expect(ctx.handlers.onEnded).toHaveBeenCalledWith({ key: 'k2' })
  })

  describe('when the prefetched file cannot play', () => {
    it('empties the standby element without failing the play being heard', async () => {
      const ctx = await prefetched()
      ctx.player.play()

      dispatch(ctx.media[1], 'error')

      expect(ctx.media[1].getAttribute('src')).toBeNull()
      expect(ctx.handlers.onFatalError).not.toHaveBeenCalled()
      expect(ctx.player.state).toMatchObject({ error: null, status: 'playing' })
    })
  })
})
