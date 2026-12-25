import { afterEach, describe, expect, it, vi } from 'vitest'
import { dispatch, lastState, setup, settle, source } from './__tests__/slotPlayer.fixture'

/** `SlotPlayer.seek` and the `seeking` window that follows it, on the native CMAF path. */
describe('SlotPlayer', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('seek', () => {
    it('moves the element, saves the position and reports it', async () => {
      const ctx = setup()
      ctx.player.setSource(source('k1'))
      await settle()
      ctx.media[0].setTiming({ duration: 200 })

      ctx.player.seek(30)

      expect(ctx.media[0].currentTime).toBe(30)
      expect(ctx.positions.save).toHaveBeenLastCalledWith('k1', 30)
      expect(lastState(ctx)).toMatchObject({ currentTime: 30 })
    })

    it('ignores a position that is not a number', async () => {
      const { media, player, positions } = setup()
      player.setSource(source('k1'))
      await settle()
      media[0].setTiming({ currentTime: 12 })
      positions.save.mockClear()

      player.seek(Number.NaN)

      expect(media[0].currentTime).toBe(12)
      expect(positions.save).not.toHaveBeenCalled()
    })

    it('saves nothing without a source', () => {
      const { player, positions } = setup()

      expect(() => player.seek(10)).not.toThrow()
      expect(positions.save).not.toHaveBeenCalled()
    })

    it('works without a position store', async () => {
      const { player } = setup({ withoutPositions: true })
      player.setSource(source('k1'))
      await settle()

      expect(() => player.seek(10)).not.toThrow()
    })

    it('stops reporting the clock until the element has seeked', async () => {
      const ctx = setup()
      ctx.player.setSource(source('k1'))
      await settle()
      ctx.player.seek(30)
      ctx.handlers.onStateChange.mockClear()

      dispatch(ctx.media[0], 'timeupdate')
      expect(ctx.handlers.onStateChange).not.toHaveBeenCalled()

      dispatch(ctx.media[0], 'seeked')
      expect(ctx.handlers.onStateChange).toHaveBeenCalledTimes(1)

      dispatch(ctx.media[0], 'timeupdate')
      expect(ctx.handlers.onStateChange).toHaveBeenCalledTimes(2)
    })
  })
})
