import { CacheModule } from '@infra/cache/cache.module'
import { Module } from '@nestjs/common'
import { RealtimeHub } from './realtime-hub'
import { RealtimePublisher } from './realtime-publisher'

/** Live updates over Redis pub/sub: publish from any process, stream from the API. */
@Module({
  imports: [CacheModule],
  providers: [RealtimePublisher, RealtimeHub],
  exports: [RealtimePublisher, RealtimeHub],
})
export class RealtimeModule {}
