import { afterEach, describe, expect, it, vi } from 'vitest'
import { dispatch, nearEnd, setup, settle, source } from './__tests__/slotPlayer.fixture'

/** A playing `k1` 30 s from its end, with `k2` prefetched into the standby element. */
const nearTheEnd = async () => {
  const ctx = setup()
  ctx.player.setSource(source('k1', 't1'))
  ctx.player.setNext(source('k2', 't2'))
  await settle()
  ctx.player.play()
  nearEnd(ctx.media[0])
  dispatch(ctx.media[0], 'progress')
  await settle()
  expect(ctx.media[1].getAttribute('src')).toBe('https://api.test/tracks/t2/cmaf/128')
  vi.useFakeTimers()
  return ctx
}

type Context = Awaited<ReturnType<typeof nearTheEnd>>

/** Moves the clock of the element being heard to `currentTime`. */
const tick = ({ media }: Context, currentTime: number) => {
  media[0].setTiming({ currentTime })
  dispatch(media[0], 'timeupdate')
}

/** The early start of the next play shortly before the current one ends. */
describe('SlotPlayer gapless hand-over', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('schedules nothing more than a second from the end', async () => {
    const ctx = await nearTheEnd()

    tick(ctx, 198.9)
    await vi.advanceTimersByTimeAsync(5_000)

    expect(ctx.media[1].play).not.toHaveBeenCalled()
  })

  it('starts the next play 50 ms before the current one ends', async () => {
    const ctx = await nearTheEnd()

    tick(ctx, 199)
    await vi.advanceTimersByTimeAsync(940)
    expect(ctx.media[1].play).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(20)
    expect(ctx.media[1].play).toHaveBeenCalledOnce()
    expect(ctx.media[1].paused).toBe(false)
  })

  it('starts at once when less than the lead time is left', async () => {
    const ctx = await nearTheEnd()

    tick(ctx, 199.99)
    await vi.advanceTimersByTimeAsync(0)

    expect(ctx.media[1].play).toHaveBeenCalledOnce()
  })

  it('schedules the hand-over only once', async () => {
    const ctx = await nearTheEnd()

    tick(ctx, 199.5)
    tick(ctx, 199.6)
    await vi.advanceTimersByTimeAsync(1_000)
    tick(ctx, 199.9)
    await vi.advanceTimersByTimeAsync(1_000)

    expect(ctx.media[1].play).toHaveBeenCalledOnce()
  })

  it('schedules nothing while the element being heard is paused', async () => {
    const ctx = await nearTheEnd()
    ctx.media[0].pause()

    tick(ctx, 199.5)
    await vi.advanceTimersByTimeAsync(1_000)

    expect(ctx.media[1].play).not.toHaveBeenCalled()
  })

  it('schedules nothing while the length is unknown', async () => {
    const ctx = await nearTheEnd()
    ctx.media[0].setTiming({ duration: Number.NaN })

    tick(ctx, 199.5)
    await vi.advanceTimersByTimeAsync(1_000)

    expect(ctx.media[1].play).not.toHaveBeenCalled()
  })

  it('schedules nothing without a next play', async () => {
    const ctx = await nearTheEnd()
    ctx.player.setNext(null)

    tick(ctx, 199.5)
    await vi.advanceTimersByTimeAsync(1_000)

    expect(ctx.media[1].play).not.toHaveBeenCalled()
  })

  it('does not start an element emptied after the hand-over was scheduled', async () => {
    const ctx = await nearTheEnd()
    tick(ctx, 199.5)

    ctx.player.setNext(null)
    await vi.advanceTimersByTimeAsync(1_000)

    expect(ctx.media[1].play).not.toHaveBeenCalled()
  })

  it('tries again when the early start was refused', async () => {
    const ctx = await nearTheEnd()
    vi.mocked(ctx.media[1].play).mockRejectedValueOnce(
      new DOMException('blocked', 'NotAllowedError'),
    )
    tick(ctx, 199.5)
    await vi.advanceTimersByTimeAsync(1_000)

    tick(ctx, 199.8)
    await vi.advanceTimersByTimeAsync(1_000)

    expect(ctx.media[1].play).toHaveBeenCalledTimes(2)
    expect(ctx.media[1].paused).toBe(false)
  })

  describe('once the next play started early', () => {
    const startedEarly = async () => {
      const ctx = await nearTheEnd()
      tick(ctx, 199.5)
      await vi.advanceTimersByTimeAsync(1_000)
      expect(ctx.media[1].paused).toBe(false)
      ctx.media[1].setTiming({ currentTime: 0.3 })
      return ctx
    }

    it.each([
      ['the listener pauses', (ctx: Context) => ctx.player.pause()],
      ['the listener seeks', (ctx: Context) => ctx.player.seek(30)],
      ['the host sets another source', (ctx: Context) => ctx.player.setSource(source('k3', 't3'))],
    ])('stops and rewinds it when %s', async (_label, act) => {
      const ctx = await startedEarly()

      act(ctx)

      expect(ctx.media[1].paused).toBe(true)
      expect(ctx.media[1].currentTime).toBe(0)
    })

    it('restarts it from the top on the switch when it was paused meanwhile', async () => {
      const ctx = await startedEarly()
      ctx.media[1].pause()
      vi.mocked(ctx.media[1].play).mockClear()

      ctx.player.setSource(source('k2', 't2'))

      expect(ctx.media[1].currentTime).toBe(0)
      expect(ctx.media[1].play).toHaveBeenCalled()
      expect(ctx.media[1].paused).toBe(false)
    })

    it('restarts it from the top after a pause and a new play', async () => {
      const ctx = await startedEarly()
      ctx.player.pause()
      ctx.player.play()
      ctx.media[1].setTiming({ currentTime: 0.3 })
      vi.mocked(ctx.media[1].play).mockClear()

      ctx.player.setSource(source('k2', 't2'))

      expect(ctx.media[1].currentTime).toBe(0)
      expect(ctx.media[1].play).toHaveBeenCalled()
      expect(ctx.media[1].paused).toBe(false)
    })
  })
})
