import { Logger } from '@nestjs/common'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LeaseService, ReleaseLease } from '../lease/lease.service.js'
import { KnowledgeIngestScheduler } from './knowledge-ingest.scheduler.js'
import type { KnowledgeIngestService } from './knowledge-ingest.service.js'

function setup() {
  const release = vi.fn<ReleaseLease>(async () => undefined)
  const acquire = vi.fn<LeaseService['acquire']>(async () => release)
  const ingest = vi.fn<KnowledgeIngestService['ingest']>(async () => ({
    status: 'skipped-unconfigured',
  }))
  const scheduler = new KnowledgeIngestScheduler(
    { ingest } as unknown as KnowledgeIngestService,
    { acquire } as unknown as LeaseService,
  )
  return { scheduler, ingest, acquire, release }
}

describe('KnowledgeIngestScheduler', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('ingests on start without holding the start up', async () => {
    const { scheduler, ingest } = setup()
    expect(scheduler.onApplicationBootstrap()).toBeUndefined()
    await vi.waitFor(() => expect(ingest).toHaveBeenCalledTimes(1))
  })

  it('leaves the run to the replica that holds the lease', async () => {
    const { scheduler, ingest, acquire } = setup()
    acquire.mockResolvedValue(undefined)
    await scheduler.ingest()
    expect(ingest).not.toHaveBeenCalled()
  })

  it('logs a failed run and frees the lease for the next one', async () => {
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined)
    const { scheduler, ingest, release } = setup()
    ingest.mockRejectedValue(new Error('qdrant down'))
    await expect(scheduler.ingest()).resolves.toBeUndefined()
    expect(error).toHaveBeenCalledTimes(1)
    expect(release).toHaveBeenCalledTimes(1)
  })
})
