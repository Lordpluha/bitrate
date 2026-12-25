import { beforeEach, describe, expect, it, vi } from 'vitest'
import { canPlayThroughMse } from '../cmaf'
import { FakeLoader } from './__tests__/slotPlayer.loader.fixture'
import {
  ladderManifest,
  lastState,
  nearEnd,
  setup,
  settle,
  source,
} from './__tests__/slotPlayer.fixture'

vi.mock('../cmaf', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  const fixture = await import('./__tests__/slotPlayer.loader.fixture')
  return { ...actual, StreamLoader: fixture.FakeLoader, canPlayThroughMse: vi.fn(() => true) }
})

const unsortedLadder = ladderManifest([320, 128, 192]) // listed out of order on purpose

/** `SlotPlayer` on the MSE path: how it builds, reports and pins the CMAF loader. */
describe('SlotPlayer with MSE', () => {
  beforeEach(() => {
    FakeLoader.reset()
    vi.mocked(canPlayThroughMse).mockReturnValue(true)
  })

  it('streams the track being heard through an active loader instead of a file', async () => {
    const ctx = setup({ streaming: { resolveManifest: vi.fn(async () => unsortedLadder) } })

    ctx.player.setSource(source('k1', 't1'))
    await settle()

    const loader = FakeLoader.last()
    expect(FakeLoader.instances).toHaveLength(1)
    expect(loader.input).toMatchObject({
      audio: ctx.media[0],
      label: 'актив',
      targetBufferSeconds: 30,
    })
    expect(loader.input.prepareKeys).toBeUndefined()
    expect(loader.start).toHaveBeenCalledOnce()
    expect(ctx.media[0].getAttribute('src')).toBeNull()
    expect(lastState(ctx)).toMatchObject({ bitrate: 128, key: 'k1', renditions: [128, 192, 320] })
  })

  it('plays the file natively when this browser cannot stream the manifest', async () => {
    vi.mocked(canPlayThroughMse).mockReturnValue(false)
    const { media, player } = setup()

    player.setSource(source('k1', 't1'))
    await settle()

    expect(FakeLoader.instances).toHaveLength(0)
    expect(media[0].getAttribute('src')).toBe('https://api.test/tracks/t1/cmaf/128')
  })

  describe('fetchRange', () => {
    it('asks the host for the byte range with the rendition size', async () => {
      const ctx = setup()
      ctx.player.setSource(source('k1', 't1'))
      await settle()
      const signal = new AbortController().signal

      await FakeLoader.last().input.fetchRange({ bitrate: 192, range: [0, 99], signal })

      expect(ctx.fetchRange).toHaveBeenCalledWith({
        bitrate: 192,
        expectedSize: 1_920,
        range: [0, 99],
        signal,
        trackId: 't1',
      })
    })

    it('refuses a bitrate the manifest does not list', async () => {
      const ctx = setup()
      ctx.player.setSource(source('k1', 't1'))
      await settle()
      const signal = new AbortController().signal

      await expect(
        FakeLoader.last().input.fetchRange({ bitrate: 999, range: [0, 99], signal }),
      ).rejects.toThrow('Unknown rendition bitrate: 999')
      expect(ctx.fetchRange).not.toHaveBeenCalled()
    })
  })

  describe('bitrate reports', () => {
    it('reports a switch of the loader being heard', async () => {
      const ctx = setup()
      ctx.player.setSource(source('k1'))
      await settle()
      ctx.handlers.onStateChange.mockClear()

      FakeLoader.last().input.onBitrateChange?.(320)

      expect(ctx.handlers.onStateChange).toHaveBeenCalledOnce()
      expect(lastState(ctx)).toMatchObject({ bitrate: 320 })
    })

    it('stays quiet about a prefetching loader and keeps the heard bitrate', async () => {
      const ctx = setup()
      ctx.player.setSource(source('k1', 't1'))
      ctx.player.setNext(source('k2', 't2'))
      await settle()
      nearEnd(ctx.media[0])
      ctx.media[0].dispatchEvent(new Event('progress'))
      await settle()
      const prefetch = FakeLoader.last()
      expect(prefetch.input).toMatchObject({
        audio: ctx.media[1],
        label: 'префетч',
        targetBufferSeconds: 10,
      })
      ctx.handlers.onStateChange.mockClear()

      prefetch.input.onBitrateChange?.(320)

      expect(ctx.handlers.onStateChange).not.toHaveBeenCalled()
      expect(ctx.player.state.bitrate).toBe(128)
    })

    it('reports nothing when a prefetching loader opens', async () => {
      const ctx = setup()
      ctx.player.setSource(source('k1', 't1'))
      ctx.player.setNext(source('k2', 't2'))
      await settle()
      ctx.handlers.onStateChange.mockClear()
      nearEnd(ctx.media[0])
      ctx.media[0].dispatchEvent(new Event('progress'))
      await settle()

      expect(FakeLoader.instances).toHaveLength(2)
      expect(ctx.handlers.onStateChange).not.toHaveBeenCalled()
    })

    it('promotes the prefetched loader to a full buffer once it is heard', async () => {
      const ctx = setup()
      ctx.player.setSource(source('k1', 't1'))
      ctx.player.setNext(source('k2', 't2'))
      await settle()
      nearEnd(ctx.media[0])
      ctx.media[0].dispatchEvent(new Event('progress'))
      await settle()

      ctx.player.setSource(source('k2', 't2'))

      expect(FakeLoader.last().promoteToActive).toHaveBeenCalledWith(30)
      expect(FakeLoader.instances[0]?.destroy).toHaveBeenCalled()
    })
  })

  describe('pinned rendition', () => {
    it.each([
      [192, 192],
      [256, 192],
      [1_000, 320],
      [64, 128],
    ])('pins %i kbps to the %i kbps rung', async (pin, rung) => {
      const { player } = setup({
        streaming: { resolveManifest: vi.fn(async () => unsortedLadder) },
      })
      player.setSource(source('k1'))
      await settle()
      /** Opening without a pin hands the loader its own choice once; only the pin counts. */
      FakeLoader.last().setAutoBitrate.mockClear()

      player.setBitrate(pin)

      expect(FakeLoader.last().setBitrate).toHaveBeenLastCalledWith(rung)
      expect(FakeLoader.last().setAutoBitrate).not.toHaveBeenCalled()
      expect(player.state.autoBitrate).toBe(false)
    })

    it('hands the choice back to the loader without a pin', async () => {
      const { player } = setup()
      player.setSource(source('k1'))
      await settle()
      FakeLoader.last().setAutoBitrate.mockClear()

      player.setBitrate(null)

      expect(FakeLoader.last().setAutoBitrate).toHaveBeenCalledOnce()
      expect(FakeLoader.last().setBitrate).not.toHaveBeenCalled()
    })

    it('applies an earlier pin to a loader as it opens', async () => {
      const { player } = setup()
      player.setBitrate(256)

      player.setSource(source('k1'))
      await settle()

      expect(FakeLoader.last().setBitrate).toHaveBeenCalledWith(192)
    })
  })
})
