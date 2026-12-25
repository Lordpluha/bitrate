import { afterEach, describe, expect, it, vi } from 'vitest'
import { lastState, setup, settle, source } from './__tests__/slotPlayer.fixture'

/** What `state` reports, and when the player reports it, on the native CMAF path. */
describe('SlotPlayer state', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('starts idle, audible, unmuted and on adaptive bitrate', () => {
    const { player } = setup()

    expect(player.state).toEqual({
      autoBitrate: true,
      bitrate: null,
      currentTime: 0,
      duration: 0,
      error: null,
      key: null,
      muted: false,
      renditions: [],
      status: 'idle',
      volume: 1,
    })
  })

  it('reports every source change and keeps the elements unmuted', () => {
    const ctx = setup()

    ctx.player.setSource(source('k1'))

    expect(lastState(ctx)).toMatchObject({ key: 'k1', status: 'paused' })
    expect(ctx.media[0].muted).toBe(false)
  })

  it('reports no CMAF ladder for a natively played file', async () => {
    const { player } = setup()
    player.setSource(source('k1'))
    await settle()

    expect(player.state.renditions).toEqual([])
  })

  it('forgets the media timing once the source is cleared', async () => {
    const { media, player } = setup()
    player.setSource(source('k1'))
    await settle()
    media[0].setTiming({ currentTime: 50, duration: 200 })
    expect(player.state).toMatchObject({ currentTime: 50, duration: 200 })

    player.setSource(null)

    expect(player.state).toMatchObject({
      currentTime: 0,
      duration: 0,
      key: null,
      renditions: [],
      status: 'idle',
    })
  })

  it.each([
    ['an infinite', Number.POSITIVE_INFINITY],
    ['a zero', 0],
    ['a negative', -1],
  ])("keeps the source's duration while the media reports %s one", (_label, duration) => {
    const { media, player } = setup()
    player.setSource({ ...source('k1'), duration: 182, startTime: 64 })

    media[0].setTiming({ currentTime: 3, duration })

    expect(player.state).toMatchObject({ currentTime: 64, duration: 182 })
  })

  describe('status', () => {
    it('is loading while a wanted play waits for data', () => {
      const { media, player } = setup()
      player.setSource(source('k1'))
      media[0].setReadyState(1)

      /** No `src` yet, so the element stays paused. */
      player.play()

      expect(player.state.status).toBe('loading')
    })

    it.each([3, 4])(
      'is paused when a wanted play has data (readyState %i) but is not running',
      (readyState) => {
        const { media, player } = setup()
        player.setSource(source('k1'))
        media[0].setReadyState(readyState)

        player.play()

        expect(player.state.status).toBe('paused')
      },
    )

    it('is paused, not loading, without a play intent', () => {
      const { media, player } = setup()
      player.setSource(source('k1'))
      media[0].setReadyState(1)

      expect(player.state.status).toBe('paused')
    })
  })

  it('reports volume and mute changes', () => {
    const ctx = setup()

    ctx.player.setVolume(0.4)
    expect(lastState(ctx)).toMatchObject({ volume: 0.4 })

    ctx.player.setMuted(true)
    expect(lastState(ctx)).toMatchObject({ muted: true })
  })

  it('reports a pinned bitrate and the return to adaptive', async () => {
    const ctx = setup()
    ctx.player.setSource(source('k1'))
    await settle()

    ctx.player.setBitrate(192)
    expect(lastState(ctx)).toMatchObject({ autoBitrate: false })

    expect(() => ctx.player.setBitrate(null)).not.toThrow()
    expect(lastState(ctx)).toMatchObject({ autoBitrate: true })
  })

  it('plays nothing when asked to play without a source', () => {
    const { media, player } = setup()

    player.play()

    expect(media[0].play).not.toHaveBeenCalled()
    expect(player.state.status).toBe('idle')
  })

  it('works on elements of a document without a window', () => {
    const owner = document.implementation.createHTMLDocument('detached')

    expect(() => setup({ owner })).not.toThrow()
  })
})
