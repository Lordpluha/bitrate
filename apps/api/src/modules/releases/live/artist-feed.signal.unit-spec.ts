import type { RealtimePublisher } from '@infra/realtime'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { ArtistFeedSignal } from './artist-feed.signal'

describe('ArtistFeedSignal', () => {
  let prisma: PrismaMock
  let publish: jest.Mock<(channel: string, message: unknown) => Promise<void>>
  let signal: ArtistFeedSignal

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    publish = jest.fn(() => Promise.resolve())
    signal = new ArtistFeedSignal(prisma, { publish } as unknown as RealtimePublisher)
  })

  it("asks the artist's open streams to rebuild the feed", async () => {
    await signal.artist('ar1')

    expect(publish).toHaveBeenCalledWith('realtime:artist:ar1:feed', { type: 'changed' })
  })

  it('finds the owner of a release written by staff or the queue', async () => {
    prisma.release.findUnique.mockResolvedValue({ ownerArtistId: 'ar1' } as never)

    await signal.release('r1')

    expect(prisma.release.findUnique).toHaveBeenCalledWith({
      where: { id: 'r1' },
      select: { ownerArtistId: true },
    })
    expect(publish).toHaveBeenCalledWith('realtime:artist:ar1:feed', { type: 'changed' })
  })

  it('finds the owner of a decided change request', async () => {
    prisma.releaseChangeRequest.findUnique.mockResolvedValue({
      release: { ownerArtistId: 'ar2' },
    } as never)

    await signal.changeRequest('c1')

    expect(publish).toHaveBeenCalledWith('realtime:artist:ar2:feed', { type: 'changed' })
  })

  it('signals each owner once for a track shared by several releases', async () => {
    prisma.releaseTrack.findMany.mockResolvedValue([
      { release: { ownerArtistId: 'ar1' } },
      { release: { ownerArtistId: 'ar1' } },
      { release: { ownerArtistId: 'ar2' } },
    ] as never)

    await signal.track('t1')

    expect(publish).toHaveBeenCalledTimes(2)
  })

  it('signals nobody for a release that is gone', async () => {
    prisma.release.findUnique.mockResolvedValue(null)

    await signal.release('missing')

    expect(publish).not.toHaveBeenCalled()
  })

  it('never fails the write it follows when the lookup fails', async () => {
    prisma.release.findUnique.mockRejectedValue(new Error('db down'))

    await expect(signal.release('r1')).resolves.toBeUndefined()
    expect(publish).not.toHaveBeenCalled()
  })
})
