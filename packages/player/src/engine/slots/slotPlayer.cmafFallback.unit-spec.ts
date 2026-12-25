import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { canPlayThroughMse } from '../cmaf'
import { FakeLoader } from './__tests__/slotPlayer.loader.fixture'
import { dispatch, renditionUrl, setup, settle, source } from './__tests__/slotPlayer.fixture'

vi.mock('../cmaf', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  const fixture = await import('./__tests__/slotPlayer.loader.fixture')
  return { ...actual, StreamLoader: fixture.FakeLoader, canPlayThroughMse: vi.fn(() => true) }
})

/** A player streaming `k1` through a loader, with `renditionUrl` counted. */
const streaming = async (isConstrained: () => boolean = () => false) => {
  const urls = vi.fn(renditionUrl)
  const ctx = setup({ streaming: { isConstrained, renditionUrl: urls } })
  ctx.player.setSource(source('k1', 't1'))
  await settle()
  return { ...ctx, loader: FakeLoader.last(), urls }
}

/** When the CMAF loader fails, the same file plays natively (ADR-0065). */
describe('SlotPlayer falling back from the CMAF loader', () => {
  beforeEach(() => {
    FakeLoader.reset()
    vi.mocked(canPlayThroughMse).mockReturnValue(true)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([
    ['fails', (loader: FakeLoader) => loader.input.onError?.(new Error('network'))],
    ['finds the codec unsupported', (loader: FakeLoader) => loader.input.onUnsupported?.()],
  ])('plays the file natively once the loader %s', async (_label, fail) => {
    const ctx = await streaming()
    ctx.media[0].setTiming({ currentTime: 42 })

    fail(ctx.loader)

    expect(ctx.loader.destroy).toHaveBeenCalled()
    expect(ctx.positions.save).toHaveBeenCalledWith('k1', 42)
    expect(ctx.media[0].getAttribute('src')).toBe('https://api.test/tracks/t1/cmaf/128')
    expect(ctx.player.state).toMatchObject({ bitrate: null, status: 'paused' })
    expect(ctx.handlers.onFatalError).not.toHaveBeenCalled()
  })

  it.each([
    ['an error', new Error('MediaSource closed')],
    ['a non-error value', 'closed'],
  ])('plays the file natively once the loader fails to start with %s', async (_label, reason) => {
    FakeLoader.nextStart = async () => {
      throw reason
    }
    const { media, player } = setup()

    player.setSource(source('k1', 't1'))
    await settle()

    expect(media[0].getAttribute('src')).toBe('https://api.test/tracks/t1/cmaf/128')
  })

  it('falls back only once however many failures follow', async () => {
    const ctx = await streaming()

    ctx.loader.input.onError?.(new Error('network'))
    ctx.loader.input.onUnsupported?.()
    ctx.loader.input.onError?.(new Error('again'))

    expect(ctx.urls).toHaveBeenCalledOnce()
  })

  it('ignores a loader failure once another track took the element', async () => {
    const ctx = await streaming()
    const first = ctx.loader
    ctx.player.setSource(source('k2', 't2'))
    await settle()
    ctx.urls.mockClear()

    first.input.onError?.(new Error('late'))
    first.input.onUnsupported?.()

    expect(ctx.urls).not.toHaveBeenCalled()
    expect(ctx.media[0].getAttribute('src')).toBeNull()
    expect(FakeLoader.last().destroy).not.toHaveBeenCalled()
  })

  it('ignores a late start failure of a loader that was replaced', async () => {
    let failStart: (reason: Error) => void = () => undefined
    FakeLoader.nextStart = () =>
      new Promise<void>((_resolve, reject) => {
        failStart = reject
      })
    const ctx = await streaming()
    FakeLoader.nextStart = async () => undefined
    ctx.player.setSource(source('k2', 't2'))
    await settle()
    ctx.urls.mockClear()

    failStart(new Error('late'))
    await settle()

    expect(ctx.urls).not.toHaveBeenCalled()
  })

  it('resumes the native file where the loader left off', async () => {
    const ctx = await streaming()
    ctx.media[0].setTiming({ currentTime: 0, duration: 200 })
    dispatch(ctx.media[0], 'loadedmetadata')
    ctx.media[0].setTiming({ currentTime: 42 })

    ctx.loader.input.onError?.(new Error('network'))
    ctx.media[0].setTiming({ currentTime: 0 })
    dispatch(ctx.media[0], 'loadedmetadata')

    expect(ctx.media[0].currentTime).toBe(42)
  })

  it('holds a wanted play for the native file on a constrained connection', async () => {
    let constrained = false
    const ctx = await streaming(() => constrained)
    ctx.player.play()
    constrained = true
    ctx.media[0].setTiming({ buffered: [[0, 1]], currentTime: 0, duration: 200 })

    ctx.loader.input.onError?.(new Error('network'))
    vi.mocked(ctx.media[0].play).mockClear()
    dispatch(ctx.media[0], 'canplay')

    expect(ctx.media[0].play).not.toHaveBeenCalled()

    ctx.media[0].setTiming({ buffered: [[0, 5]] })
    dispatch(ctx.media[0], 'progress')
    expect(ctx.media[0].play).toHaveBeenCalled()
  })
})
