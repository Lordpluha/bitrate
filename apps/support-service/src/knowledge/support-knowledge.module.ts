import { Module } from '@nestjs/common'
import { KnowledgeIngestScheduler } from './knowledge-ingest.scheduler.js'
import { KnowledgeIngestService } from './knowledge-ingest.service.js'
import { knowledgeIngestDepsProvider } from './knowledge-ingest-deps.provider.js'

/** The support assistant's knowledge index (ADR-0075), rebuilt from the bundled help articles. */
@Module({
  providers: [knowledgeIngestDepsProvider, KnowledgeIngestService, KnowledgeIngestScheduler],
})
export class SupportKnowledgeModule {}
