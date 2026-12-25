import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  cmafManifest,
  deferred,
  dispatch,
  lastState,
  setup,
  settle,
  source,
} from './__tests__/slotPlayer.fixture'
import type { TrackManifest } from '../../contract'

/** `setSource` on the native CMAF path: attaching, replacing, clearing and failing a source. */
describe('SlotPlayer setSource', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('forgets no position on the first source', () => {
    const { player, positions } = setup()

    player.setSource(source('k1'))

    expect(positions.remove).not.toHaveBeenCalled()
  })

  it('keeps the position and the error of a source set again under the same key', async () => {
    const { media, player, positions } = setup()
    player.setSource(source('k1'))
    await settle()
    dispatch(media[0], 'error')

    player.setSource({ ...source('k1'), duration: 100 })

    expect(positions.remove).not.toHaveBeenCalled()
    expect(player.state.status).toBe('error')
  })

  it('clears the error once the source moves on', async () => {
    const { media, player } = setup()
    player.setSource(source('k1'))
    await settle()
    dispatch(media[0], 'error')

    player.setSource(source('k2'))

    expect(player.state.error).toBeNull()
  })

  it('moves on without a position store', () => {
    const { player } = setup({ withoutPositions: true })
    player.setSource(source('k1'))

    expect(() => player.setSource(source('k2'))).not.toThrow()
  })

  it('starts a play asked for earlier as soon as the source is set', () => {
    const { media, player } = setup()
    player.play()

    player.setSource(source('k1'))

    expect(media[0].play).toHaveBeenCalled()
  })

  it('touches only the element it plays into, loading it once', async () => {
    const { media, player } = setup()

    player.setSource(source('k1'))
    await settle()

    expect(media[0].load).toHaveBeenCalledTimes(1)
    expect(media[1].load).not.toHaveBeenCalled()
  })

  it('empties the element at once when another source takes it', async () => {
    const { media, player } = setup()
    player.setSource(source('k1'))
    await settle()
    player.play()

    player.setSource(source('k2'))

    expect(media[0].getAttribute('src')).toBeNull()
    expect(media[0].paused).toBe(true)
  })

  it('stops and empties the element when the source is cleared', async () => {
    const { media, player } = setup()
    player.setSource(source('k1'))
    await settle()
    player.play()
    vi.mocked(media[0].load).mockClear()

    expect(() => player.setSource(null)).not.toThrow()

    expect(media[0].getAttribute('src')).toBeNull()
    expect(media[0].paused).toBe(true)
    expect(media[0].load).toHaveBeenCalledTimes(1)
    expect(player.state.status).toBe('idle')
  })

  it('attaches nothing when the source is cleared before its manifest arrives', async () => {
    const { media, player } = setup()
    player.setSource(source('k1'))
    player.setSource(null)
    await settle()

    expect(media[0].getAttribute('src')).toBeNull()
  })

  it('sets crossorigin on the element only when the host asks for it', () => {
    const plain = setup()
    plain.player.setSource(source('k1'))
    expect(plain.media[0].crossOrigin).toBeNull()

    const credentialed = setup({ streaming: { crossOrigin: 'use-credentials' } })
    credentialed.player.setSource(source('k1'))
    expect(credentialed.media[0].crossOrigin).toBe('use-credentials')
  })

  it('ignores the failure of a manifest the slot no longer waits for', async () => {
    const first = deferred<TrackManifest | null>()
    const { handlers, media, player } = setup({
      streaming: {
        resolveManifest: vi.fn((trackId: string) =>
          trackId === 't1' ? first.promise : Promise.resolve(cmafManifest),
        ),
      },
    })
    player.setSource(source('k1', 't1'))
    player.setSource(source('k2', 't2'))
    await settle()

    first.reject(new Error('network'))
    await settle()

    expect(handlers.onFatalError).not.toHaveBeenCalled()
    expect(media[0].getAttribute('src')).toBe('https://api.test/tracks/t2/cmaf/128')
  })

  describe('when nothing can play the track being heard', () => {
    it('empties the element and reports the error state before the fatal error', async () => {
      const ctx = setup()
      ctx.player.setSource(source('k1'))
      await settle()
      ctx.player.play()

      dispatch(ctx.media[0], 'error')

      expect(ctx.media[0].getAttribute('src')).toBeNull()
      expect(lastState(ctx)).toMatchObject({ status: 'error' })
      expect(ctx.handlers.onFatalError).toHaveBeenCalledOnce()
    })

    it('does not resume on its own once the host sets another source', async () => {
      const { media, player } = setup()
      player.setSource(source('k1'))
      await settle()
      player.play()
      dispatch(media[0], 'error')
      vi.mocked(media[0].play).mockClear()

      player.setSource(source('k2'))
      await settle()
      dispatch(media[0], 'canplay')

      expect(media[0].play).not.toHaveBeenCalled()
    })
  })
})
