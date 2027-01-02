import { StorageCoreModule } from '@infra/storage/storage-core.module'
import { Module } from '@nestjs/common'
import { GenreDetectionPoller } from './genre-detection.poller'
import { GenreDetectionService } from './genre-detection.service'

/**
 * Genre detection from audio. Only the standalone worker imports it: the API process serves
 * requests and must not spend its CPU on inference.
 */
@Module({
  imports: [StorageCoreModule],
  providers: [GenreDetectionService, GenreDetectionPoller],
})
export class GenreDetectionModule {}
