// biome-ignore lint/style/useImportType: Nest needs this class in emitted constructor metadata.
import { PrismaService } from '@infra/prisma/prisma.service'
// biome-ignore lint/style/useImportType: Nest needs this class in emitted constructor metadata.
import { REALTIME_CHANNELS, RealtimePublisher } from '@infra/realtime'
import { Injectable } from '@nestjs/common'

/** The only message on an artist's feed channel: rebuild the feed, something under it moved. */
export const ARTIST_FEED_CHANGED = { type: 'changed' } as const

/**
 * Tells an artist's open notification centre that its derived feed may have changed. The feed
 * is computed from release, task, delivery and review state, so the signal carries no data;
 * the stream rebuilds the feed. Never throws: a missed signal only delays the next refresh.
 */
@Injectable()
export class ArtistFeedSignal {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimePublisher,
  ) {}

  async artist(artistId: string): Promise<void> {
    await this.realtime.publish(REALTIME_CHANNELS.artistFeed(artistId), ARTIST_FEED_CHANGED)
  }

  /** For staff and queue writes, which know the release but not its owner. */
  async release(releaseId: string): Promise<void> {
    const release = await this.prisma.release
      .findUnique({ where: { id: releaseId }, select: { ownerArtistId: true } })
      .catch(() => null)
    if (release) await this.artist(release.ownerArtistId)
  }

  /** For staff decisions on a change request. */
  async changeRequest(requestId: string): Promise<void> {
    const request = await this.prisma.releaseChangeRequest
      .findUnique({
        where: { id: requestId },
        select: { release: { select: { ownerArtistId: true } } },
      })
      .catch(() => null)
    if (request) await this.artist(request.release.ownerArtistId)
  }

  /** For a finished conversion, which may complete every release the track belongs to. */
  async track(trackId: string): Promise<void> {
    const links = await this.prisma.releaseTrack
      .findMany({ where: { trackId }, select: { release: { select: { ownerArtistId: true } } } })
      .catch(() => [])
    const owners = new Set(links.map((link) => link.release.ownerArtistId))
    await Promise.all([...owners].map((artistId) => this.artist(artistId)))
  }
}
