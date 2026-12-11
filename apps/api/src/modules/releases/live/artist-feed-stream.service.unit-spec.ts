import type { ChannelStream, RealtimeHub } from '@infra/realtime'
import { describe, expect, it, jest } from '@jest/globals'
import type { Request, Response } from 'express'
import type { ArtistNotificationsService } from '../artist-notifications.service'
import { ArtistFeedStreamService } from './artist-feed-stream.service'

jest.mock('@infra/realtime/sse/serve-channel-stream', () => ({
  serveChannelStream: jest.fn(() => Promise.resolve()),
}))

const { serveChannelStream } = jest.requireMock<{
  serveChannelStream: jest.Mock<(...args: unknown[]) => Promise<void>>
}>('@infra/realtime/sse/serve-channel-stream')

describe('ArtistFeedStreamService', () => {
  const feed = { data: [], unread: 2, seenAt: null }

  const serve = async () => {
    serveChannelStream.mockClear()
    const list = jest.fn((_artistId: string) => Promise.resolve(feed))
    const service = new ArtistFeedStreamService(
      { list } as unknown as ArtistNotificationsService,
      {} as RealtimeHub,
    )
    await service.serve('ar1', {} as Request, {} as Response)
    return { list, stream: serveChannelStream.mock.calls[0]?.[3] as ChannelStream }
  }

  it("follows the artist's feed channel and rebuilds bursts once", async () => {
    const { stream } = await serve()

    expect(stream.channel).toBe('realtime:artist:ar1:feed')
    expect(stream.coalesce).toBe(true)
  })

  it('sends the whole feed on connect and after a change', async () => {
    const { stream, list } = await serve()
    const frame = `event: feed\ndata: ${JSON.stringify(feed)}\n\n`

    await expect(stream.open()).resolves.toBe(frame)
    await expect(stream.frame({ type: 'changed' })).resolves.toBe(frame)
    expect(list).toHaveBeenCalledWith('ar1')
  })
})
