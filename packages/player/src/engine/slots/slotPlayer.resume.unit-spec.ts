import { afterEach, describe, expect, it, vi } from 'vitest'
import { dispatch, setup, settle, source } from './__tests__/slotPlayer.fixture'

/** Where a play resumes once the element loads its metadata, on the native CMAF path. */
describe('SlotPlayer resume', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('resuming once metadata loads', () => {
    it.each([
      ['nothing was played yet', 0, 5],
      ['the play reached its end', 200, 5],
      ['the saved position is past the end', 250, 5],
      ['the play is part-way', 42, 42],
    ])('when %s', async (_label, saved, expected) => {
      const ctx = setup()
      ctx.positions.save('k1', saved)
      ctx.player.setSource(source('k1'))
      await settle()
      ctx.media[0].setTiming({ currentTime: 5, duration: 200 })

      dispatch(ctx.media[0], 'loadedmetadata')

      expect(ctx.media[0].currentTime).toBe(expected)
    })

    it('resumes only on the first metadata of the play', async () => {
      const ctx = setup()
      ctx.positions.save('k1', 42)
      ctx.player.setSource(source('k1'))
      await settle()
      ctx.media[0].setTiming({ duration: 200 })
      dispatch(ctx.media[0], 'loadedmetadata')

      ctx.media[0].setTiming({ currentTime: 90 })
      dispatch(ctx.media[0], 'loadedmetadata')

      expect(ctx.media[0].currentTime).toBe(90)
    })

    it('does not resume a play the element no longer holds', async () => {
      const ctx = setup()
      ctx.player.setSource({ ...source('k1'), startTime: 42 })
      ctx.player.setSource(source('k2'))
      await settle()
      ctx.media[0].setTiming({ duration: 200 })

      dispatch(ctx.media[0], 'loadedmetadata')

      expect(ctx.media[0].currentTime).toBe(0)
    })

    it("resumes from the source's start without a position store", async () => {
      const ctx = setup({ withoutPositions: true })
      ctx.player.setSource({ ...source('k1'), startTime: 64 })
      await settle()
      ctx.media[0].setTiming({ duration: 200 })

      dispatch(ctx.media[0], 'loadedmetadata')

      expect(ctx.media[0].currentTime).toBe(64)
    })
  })
})
