import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { canPlayThroughMse, probeClearKeyCbcs, startClearKeySession } from '../cmaf'
import { FakeLoader } from './__tests__/slotPlayer.loader.fixture'
import { cmafManifest, setup, settle, source } from './__tests__/slotPlayer.fixture'
import type { TrackManifest } from '../../contract'

vi.mock('../cmaf', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  const fixture = await import('./__tests__/slotPlayer.loader.fixture')
  return {
    ...actual,
    StreamLoader: fixture.FakeLoader,
    canPlayThroughMse: vi.fn(() => true),
    probeClearKeyCbcs: vi.fn(async () => null),
    startClearKeySession: vi.fn(),
  }
})

const KEY_ID = '0123456789abcdef0123456789abcdef'

/** Every rendition of `manifest` encrypted, except the bitrates listed as clear. */
const encryptedManifest = (
  manifest: TrackManifest,
  clearBitrates: readonly number[] = [],
): TrackManifest => ({
  ...manifest,
  renditions: manifest.renditions.map((rendition) => ({
    ...rendition,
    encryption: clearBitrates.includes(rendition.bitrate)
      ? null
      : { scheme: 'cbcs' as const, keyId: KEY_ID },
  })),
})

/** What `navigator.requestMediaKeySystemAccess` resolved; only its identity matters here. */
const access = {} as MediaKeySystemAccess
const session = {} as MediaKeySession

/** 128 and 320 encrypted, 192 clear. */
const mixed = encryptedManifest(cmafManifest, [192])

const licensed = (manifest: TrackManifest) => {
  const requestLicense = vi.fn(async () => new ArrayBuffer(4))
  const ctx = setup({ streaming: { requestLicense, resolveManifest: vi.fn(async () => manifest) } })
  return { ...ctx, requestLicense }
}

const bitrates = (loader: FakeLoader) => loader.input.manifest.renditions.map((r) => r.bitrate)

/** Encrypted tracks through EME ClearKey `cbcs` (ADR-0077). */
describe('SlotPlayer with ClearKey', () => {
  beforeEach(() => {
    FakeLoader.reset()
    vi.mocked(canPlayThroughMse).mockReturnValue(true)
    vi.mocked(probeClearKeyCbcs).mockResolvedValue(access)
    vi.mocked(startClearKeySession).mockResolvedValue(session)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('streams the encrypted ladder with a key session opener', async () => {
    const ctx = licensed(mixed)
    ctx.player.setSource(source('k1', 't1'))
    await settle()

    const loader = FakeLoader.last()
    expect(bitrates(loader)).toEqual([128, 320])
    expect(ctx.player.state.renditions).toEqual([128, 320])
    const message = new ArrayBuffer(2)

    await expect(loader.input.prepareKeys?.(ctx.media[0])).resolves.toBe(session)
    const opened = vi.mocked(startClearKeySession).mock.lastCall?.[0]
    expect(opened).toMatchObject({ access, keyId: KEY_ID, media: ctx.media[0] })
    await opened?.requestLicense(message)
    expect(ctx.requestLicense).toHaveBeenCalledWith({ message, trackId: 't1' })
  })

  it('asks the host for encrypted byte ranges', async () => {
    const ctx = licensed(mixed)
    ctx.player.setSource(source('k1', 't1'))
    await settle()
    const signal = new AbortController().signal

    await FakeLoader.last().input.fetchRange({ bitrate: 320, range: [0, 9], signal })

    expect(ctx.fetchRange).toHaveBeenCalledWith(
      expect.objectContaining({ bitrate: 320, encrypted: true }),
    )
  })

  it('streams only clear renditions when the browser has no ClearKey cbcs', async () => {
    vi.mocked(probeClearKeyCbcs).mockResolvedValue(null)
    const ctx = licensed(mixed)
    ctx.player.setSource(source('k1', 't1'))
    await settle()

    expect(bitrates(FakeLoader.last())).toEqual([192])
    expect(FakeLoader.last().input.prepareKeys).toBeUndefined()
  })

  it('streams only clear renditions when the probe fails', async () => {
    vi.mocked(probeClearKeyCbcs).mockRejectedValue(new Error('EME blocked'))
    const ctx = licensed(mixed)
    ctx.player.setSource(source('k1', 't1'))
    await settle()

    expect(bitrates(FakeLoader.last())).toEqual([192])
  })

  it('probes nothing and attaches at once without a licence channel', async () => {
    const { player } = setup({ streaming: { resolveManifest: vi.fn(async () => mixed) } })
    player.setSource(source('k1', 't1'))
    await settle()

    expect(probeClearKeyCbcs).not.toHaveBeenCalled()
    expect(bitrates(FakeLoader.last())).toEqual([192])
  })

  it('probes nothing for a clear track', async () => {
    const ctx = licensed(cmafManifest)
    ctx.player.setSource(source('k1', 't1'))
    await settle()

    expect(probeClearKeyCbcs).not.toHaveBeenCalled()
    expect(bitrates(FakeLoader.last())).toEqual([128, 192, 320])
  })

  it('probes once for every encrypted track that follows', async () => {
    const ctx = licensed(mixed)
    ctx.player.setSource(source('k1', 't1'))
    await settle()
    ctx.player.setSource(source('k2', 't2'))
    await settle()

    expect(probeClearKeyCbcs).toHaveBeenCalledOnce()
    expect(bitrates(FakeLoader.last())).toEqual([128, 320])
  })

  it('attaches nothing when another track took the element during the probe', async () => {
    let grant: (value: MediaKeySystemAccess | null) => void = () => undefined
    vi.mocked(probeClearKeyCbcs).mockReturnValue(
      new Promise((resolve) => {
        grant = resolve
      }),
    )
    const ctx = setup({
      streaming: {
        requestLicense: vi.fn(async () => new ArrayBuffer(0)),
        resolveManifest: vi.fn(async (trackId: string) =>
          trackId === 't1' ? mixed : cmafManifest,
        ),
      },
    })
    ctx.player.setSource(source('k1', 't1'))
    await settle()
    ctx.player.setSource(source('k2', 't2'))
    await settle()

    grant(access)
    await settle()

    expect(FakeLoader.instances).toHaveLength(1)
    expect(bitrates(FakeLoader.last())).toEqual([128, 192, 320])
  })

  it('falls back to the clear rendition natively once the encrypted loader fails', async () => {
    const ctx = licensed(mixed)
    ctx.player.setSource(source('k1', 't1'))
    await settle()

    FakeLoader.last().input.onError?.(new Error('licence refused'))

    expect(ctx.media[0].getAttribute('src')).toBe('https://api.test/tracks/t1/cmaf/192')
  })

  it('stops with a fatal error when an encrypted-only track has nothing clear to fall back to', async () => {
    const ctx = licensed(encryptedManifest(cmafManifest))
    ctx.player.setSource(source('k1', 't1'))
    await settle()
    ctx.player.play()

    FakeLoader.last().input.onError?.(new Error('licence refused'))

    expect(ctx.media[0].getAttribute('src')).toBeNull()
    expect(ctx.handlers.onFatalError).toHaveBeenCalledOnce()
    expect(ctx.player.state).toMatchObject({ renditions: [], status: 'error' })
  })
})
