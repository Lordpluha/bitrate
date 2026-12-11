import { describe, expect, it, jest } from '@jest/globals'
import type { CallHandler, ExecutionContext } from '@nestjs/common'
import { firstValueFrom, of, throwError } from 'rxjs'
import type { ArtistFeedSignal } from './artist-feed.signal'
import { SignalArtistFeedInterceptor } from './signal-artist-feed.interceptor'
import { SignalChangeRequestOwnerInterceptor } from './signal-change-request-owner.interceptor'
import { SignalReleaseOwnerInterceptor } from './signal-release-owner.interceptor'

type FakeRequest = { method: string; artist?: { id: string }; params?: Record<string, string> }

const contextFor = (request: FakeRequest) =>
  ({ switchToHttp: () => ({ getRequest: () => request }) }) as unknown as ExecutionContext

const ok: CallHandler = { handle: () => of('result') }

const makeSignal = () => {
  const resolved = () => jest.fn((_id: string) => Promise.resolve())
  return { artist: resolved(), release: resolved(), changeRequest: resolved() }
}

const run = (
  interceptor: { intercept: SignalArtistFeedInterceptor['intercept'] },
  request: FakeRequest,
  next = ok,
) => firstValueFrom(interceptor.intercept(contextFor(request), next))

describe('SignalArtistFeedInterceptor', () => {
  it("signals the artist's feed after a successful write and keeps the result", async () => {
    const signal = makeSignal()
    const interceptor = new SignalArtistFeedInterceptor(signal as unknown as ArtistFeedSignal)

    await expect(run(interceptor, { method: 'POST', artist: { id: 'ar1' } })).resolves.toBe(
      'result',
    )
    expect(signal.artist).toHaveBeenCalledWith('ar1')
  })

  it('signals nothing for a read', async () => {
    const signal = makeSignal()
    const interceptor = new SignalArtistFeedInterceptor(signal as unknown as ArtistFeedSignal)

    await run(interceptor, { method: 'GET', artist: { id: 'ar1' } })

    expect(signal.artist).not.toHaveBeenCalled()
  })

  it('signals nothing when the write failed', async () => {
    const signal = makeSignal()
    const interceptor = new SignalArtistFeedInterceptor(signal as unknown as ArtistFeedSignal)
    const failing: CallHandler = { handle: () => throwError(() => new Error('conflict')) }

    await expect(
      run(interceptor, { method: 'PATCH', artist: { id: 'ar1' } }, failing),
    ).rejects.toThrow('conflict')
    expect(signal.artist).not.toHaveBeenCalled()
  })
})

describe('staff route interceptors', () => {
  it('signals the owner of the release a staff decision addressed', async () => {
    const signal = makeSignal()
    const interceptor = new SignalReleaseOwnerInterceptor(signal as unknown as ArtistFeedSignal)

    await run(interceptor, { method: 'POST', params: { id: 'r1' } })

    expect(signal.release).toHaveBeenCalledWith('r1')
  })

  it('signals the owner behind a decided change request', async () => {
    const signal = makeSignal()
    const interceptor = new SignalChangeRequestOwnerInterceptor(
      signal as unknown as ArtistFeedSignal,
    )

    await run(interceptor, { method: 'POST', params: { id: 'c1' } })

    expect(signal.changeRequest).toHaveBeenCalledWith('c1')
  })

  it('signals nothing for a staff read', async () => {
    const signal = makeSignal()
    const interceptor = new SignalReleaseOwnerInterceptor(signal as unknown as ArtistFeedSignal)

    await run(interceptor, { method: 'GET', params: { id: 'r1' } })

    expect(signal.release).not.toHaveBeenCalled()
  })
})
