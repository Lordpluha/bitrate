import { afterEach, describe, expect, it, vi } from 'vitest'
import { dispatch, setup, settle, source } from './__tests__/slotPlayer.fixture'

/** A player with `k1` attached to the first element. */
const attached = async (isConstrained: () => boolean = () => false) => {
  const ctx = setup({ streaming: { isConstrained } })
  ctx.player.setSource(source('k1', 't1'))
  await settle()
  return ctx
}

/** How the player reacts to each media element's own events, on the native CMAF path. */
describe('SlotPlayer media events', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  describe('of the standby element', () => {
    it.each(['loadedmetadata', 'timeupdate', 'seeked', 'play', 'pause', 'ended'])(
      'ignores %s',
      async (type) => {
        const ctx = await attached()
        ctx.handlers.onStateChange.mockClear()

        dispatch(ctx.media[1], type)

        expect(ctx.handlers.onStateChange).not.toHaveBeenCalled()
        expect(ctx.handlers.onPlayingChange).not.toHaveBeenCalled()
        expect(ctx.handlers.onEnded).not.toHaveBeenCalled()
        expect(ctx.positions.save).not.toHaveBeenCalled()
      },
    )

    it('does not start it on canplay or progress', async () => {
      const ctx = await attached()
      ctx.player.play()

      dispatch(ctx.media[1], 'canplay')
      dispatch(ctx.media[1], 'progress')

      expect(ctx.media[1].play).not.toHaveBeenCalled()
    })
  })

  it('reports loaded metadata of the element being heard', async () => {
    const ctx = await attached()
    ctx.handlers.onStateChange.mockClear()

    dispatch(ctx.media[0], 'loadedmetadata')

    expect(ctx.handlers.onStateChange).toHaveBeenCalledOnce()
  })

  describe('timeupdate', () => {
    it('saves the position at most once a second', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(10_000)
      const ctx = await attached()
      ctx.media[0].setTiming({ currentTime: 5 })

      dispatch(ctx.media[0], 'timeupdate')
      expect(ctx.positions.save).toHaveBeenLastCalledWith('k1', 5)
      ctx.positions.save.mockClear()

      vi.setSystemTime(10_999)
      dispatch(ctx.media[0], 'timeupdate')
      expect(ctx.positions.save).not.toHaveBeenCalled()

      vi.setSystemTime(11_000)
      ctx.media[0].setTiming({ currentTime: 6 })
      dispatch(ctx.media[0], 'timeupdate')
      expect(ctx.positions.save).toHaveBeenCalledWith('k1', 6)
    })

    it('reports the clock of the element being heard', async () => {
      const ctx = await attached()
      ctx.media[0].setTiming({ currentTime: 7, duration: 200 })
      ctx.handlers.onStateChange.mockClear()

      dispatch(ctx.media[0], 'timeupdate')

      expect(ctx.handlers.onStateChange).toHaveBeenCalledWith(
        expect.objectContaining({ currentTime: 7 }),
      )
    })
  })

  describe('canplay', () => {
    it('does not play without a play intent', async () => {
      const ctx = await attached()

      dispatch(ctx.media[0], 'canplay')

      expect(ctx.media[0].play).not.toHaveBeenCalled()
    })

    it('does not play an element that is already playing again', async () => {
      const ctx = await attached()
      ctx.player.play()
      vi.mocked(ctx.media[0].play).mockClear()

      dispatch(ctx.media[0], 'canplay')

      expect(ctx.media[0].play).not.toHaveBeenCalled()
    })

    it('starts a play that was not held back even on a constrained connection', async () => {
      let constrained = false
      const ctx = setup({ streaming: { isConstrained: () => constrained } })
      ctx.player.setSource(source('k1', 't1'))
      /** Asked for before the file is attached, so the element refuses it. */
      ctx.player.play()
      await settle()
      constrained = true
      ctx.media[0].setTiming({ buffered: [[0, 1]], currentTime: 0, duration: 200 })

      dispatch(ctx.media[0], 'canplay')

      expect(ctx.media[0].paused).toBe(false)
    })

    it('releases a held play once enough is buffered, and only once', async () => {
      const ctx = await attached(() => true)
      ctx.media[0].setTiming({ buffered: [[0, 1]], currentTime: 0, duration: 200 })
      ctx.player.play()
      dispatch(ctx.media[0], 'canplay')
      expect(ctx.media[0].play).not.toHaveBeenCalled()

      ctx.media[0].setTiming({ buffered: [[0, 5]] })
      dispatch(ctx.media[0], 'canplay')
      expect(ctx.media[0].play).toHaveBeenCalledOnce()

      dispatch(ctx.media[0], 'progress')
      expect(ctx.media[0].play).toHaveBeenCalledOnce()
    })
  })

  describe('progress', () => {
    it('keeps holding a play while too little is buffered', async () => {
      const ctx = await attached(() => true)
      ctx.media[0].setTiming({ buffered: [[0, 1]], currentTime: 0, duration: 200 })
      ctx.player.play()

      dispatch(ctx.media[0], 'progress')

      expect(ctx.media[0].play).not.toHaveBeenCalled()
    })

    it('does not play a running element again', async () => {
      const ctx = await attached()
      ctx.player.play()
      vi.mocked(ctx.media[0].play).mockClear()

      dispatch(ctx.media[0], 'progress')

      expect(ctx.media[0].play).not.toHaveBeenCalled()
    })

    it('resumes a wanted play that the element dropped', async () => {
      const ctx = await attached()
      ctx.player.play()
      ctx.media[0].pause()
      vi.mocked(ctx.media[0].play).mockClear()

      dispatch(ctx.media[0], 'progress')

      expect(ctx.media[0].play).toHaveBeenCalledOnce()
    })

    it('does not resume a play the listener paused', async () => {
      const ctx = await attached()
      ctx.player.play()
      ctx.player.pause()
      vi.mocked(ctx.media[0].play).mockClear()

      dispatch(ctx.media[0], 'progress')

      expect(ctx.media[0].play).not.toHaveBeenCalled()
    })
  })
})
