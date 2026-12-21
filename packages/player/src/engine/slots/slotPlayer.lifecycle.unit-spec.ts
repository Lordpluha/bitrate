import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  deferred,
  dispatch,
  emptyManifest,
  ladderManifest,
  setup,
  settle,
  source,
} from './__tests__/slotPlayer.fixture'
import type { TrackManifest } from '../../contract'

/** Resuming, saving and ending a play, and tearing the player down, on the native CMAF path. */
describe('SlotPlayer lifecycle', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('pause of the element being heard', () => {
    it('saves the position and reports the pause', async () => {
      const ctx = setup()
      ctx.player.setSource(source('k1'))
      await settle()
      ctx.player.play()
      ctx.media[0].setTiming({ currentTime: 12 })
      ctx.handlers.onStateChange.mockClear()

      ctx.media[0].pause()

      expect(ctx.positions.save).toHaveBeenCalledWith('k1', 12)
      expect(ctx.handlers.onStateChange).toHaveBeenCalled()
      expect(ctx.handlers.onPlayingChange).toHaveBeenLastCalledWith(false)
    })

    it('is not a pause when the play reached its end', async () => {
      const ctx = setup()
      ctx.player.setSource(source('k1'))
      await settle()
      ctx.player.play()
      ctx.media[0].setEnded(true)

      ctx.media[0].pause()

      expect(ctx.handlers.onPlayingChange).not.toHaveBeenCalledWith(false)
      expect(ctx.positions.save).not.toHaveBeenCalled()
    })
  })

  describe('ended', () => {
    it('reports the state and the end, even without a position store', async () => {
      const ctx = setup({ withoutPositions: true })
      ctx.player.setSource(source('k1'))
      await settle()
      ctx.handlers.onStateChange.mockClear()

      dispatch(ctx.media[0], 'ended')

      expect(ctx.handlers.onStateChange).toHaveBeenCalled()
      expect(ctx.handlers.onEnded).toHaveBeenCalledWith({ key: 'k1' })
    })

    it('reports nothing once the source is cleared', async () => {
      const ctx = setup()
      ctx.player.setSource(source('k1'))
      await settle()
      ctx.player.setSource(null)

      dispatch(ctx.media[0], 'ended')

      expect(ctx.handlers.onEnded).not.toHaveBeenCalled()
    })
  })

  it('plays an attached element once, without replaying it on progress', async () => {
    const ctx = setup()
    ctx.player.setSource(source('k1'))
    await settle()
    ctx.player.play()
    expect(ctx.media[0].play).toHaveBeenCalledOnce()

    dispatch(ctx.media[0], 'progress')

    expect(ctx.media[0].play).toHaveBeenCalledOnce()
  })

  it('loads nothing when cleared before any source', () => {
    const { media, player } = setup()

    player.setSource(null)

    expect(media[0].load).not.toHaveBeenCalled()
    expect(media[1].load).not.toHaveBeenCalled()
  })

  it.each([
    [1_000, 320],
    [64, 128],
  ])('pins %i kbps natively to the %i kbps rung of an unsorted ladder', async (pin, rung) => {
    const { media, player } = setup({
      streaming: { resolveManifest: vi.fn(async () => ladderManifest([320, 128, 192])) },
    })
    player.setBitrate(pin)

    player.setSource(source('k1', 't1'))
    await settle()

    expect(media[0].getAttribute('src')).toBe(`https://api.test/tracks/t1/cmaf/${rung}`)
  })

  it('stops with a fatal error for a manifest without renditions', async () => {
    const { handlers, player } = setup({
      streaming: { resolveManifest: vi.fn(async () => emptyManifest) },
    })
    player.setSource(source('k1'))

    await settle()

    expect(handlers.onFatalError).toHaveBeenCalledOnce()
  })

  it('attaches nothing from a manifest that arrives after another track took the element', async () => {
    const first = deferred<TrackManifest | null>()
    const { media, player } = setup({
      streaming: {
        resolveManifest: vi.fn((trackId: string) =>
          trackId === 't1' ? first.promise : new Promise<TrackManifest | null>(() => undefined),
        ),
      },
    })
    player.setSource(source('k1', 't1'))
    player.setSource(source('k2', 't2'))

    first.resolve(ladderManifest([128]))
    await settle()

    expect(media[0].getAttribute('src')).toBeNull()
  })

  describe('destroy', () => {
    it('saves the position, empties both elements and goes quiet', async () => {
      const ctx = setup()
      ctx.player.setSource(source('k1'))
      await settle()
      ctx.media[0].setTiming({ currentTime: 21 })
      ctx.handlers.onStateChange.mockClear()

      ctx.player.destroy()

      expect(ctx.positions.save).toHaveBeenCalledWith('k1', 21)
      expect(ctx.media[0].getAttribute('src')).toBeNull()
      ctx.player.setVolume(0.5)
      dispatch(ctx.media[0], 'ended')
      expect(ctx.handlers.onStateChange).not.toHaveBeenCalled()
      expect(ctx.handlers.onEnded).not.toHaveBeenCalled()
    })

    it('saves nothing on pagehide without a source', () => {
      const { player, positions } = setup()

      window.dispatchEvent(new Event('pagehide'))

      expect(positions.save).not.toHaveBeenCalled()
      player.destroy()
    })
  })
})
