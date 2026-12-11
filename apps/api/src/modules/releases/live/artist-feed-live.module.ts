import { PrismaModule } from '@infra/prisma/prisma.module'
import { RealtimeModule } from '@infra/realtime'
import { Module } from '@nestjs/common'
import { ArtistFeedSignal } from './artist-feed.signal'
import { SignalArtistFeedInterceptor } from './signal-artist-feed.interceptor'
import { SignalChangeRequestOwnerInterceptor } from './signal-change-request-owner.interceptor'
import { SignalReleaseOwnerInterceptor } from './signal-release-owner.interceptor'

const SIGNALS = [
  ArtistFeedSignal,
  SignalArtistFeedInterceptor,
  SignalReleaseOwnerInterceptor,
  SignalChangeRequestOwnerInterceptor,
]

/** Signals that rebuild an artist's live notification feed; used by the API and admin-api. */
@Module({
  imports: [PrismaModule, RealtimeModule],
  providers: SIGNALS,
  exports: [...SIGNALS, RealtimeModule],
})
export class ArtistFeedLiveModule {}
