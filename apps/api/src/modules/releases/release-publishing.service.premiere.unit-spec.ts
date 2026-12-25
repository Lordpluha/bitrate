import {
  RELEASE_PUBLISHING_JOB_OPTIONS,
  RELEASE_PUBLISHING_JOBS,
} from '@infra/queues/release-publishing.queue'
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals'
import { ConflictException } from '@nestjs/common'
import { RELEASE_ERRORS } from './errors'
import {
  createPublishingHarness,
  NOW,
  OWNER,
  type PublishingHarness,
  RELEASE,
  releasePublishingHarnessCleanup,
  SUMMARY,
  VERSION,
} from './release-publishing.service.fixtures'

const OTHER = '0199aee0-0000-7000-8000-000000000002'
const MISSED = new Date('2026-10-27T11:00:00.000Z')

describe('ReleasePublishingService premieres', () => {
  let h: PublishingHarness

  beforeEach(() => {
    h = createPublishingHarness()
  })

  afterEach(releasePublishingHarnessCleanup)

  describe('onApplicationBootstrap', () => {
    it('re-queues every scheduled premiere whose time has passed under its premiere job id', async () => {
      h.prisma.release.findMany.mockResolvedValue([
        { id: RELEASE, scheduledAt: MISSED },
        { id: OTHER, scheduledAt: null },
      ] as never)

      await h.service.onApplicationBootstrap()

      expect(h.prisma.release.findMany).toHaveBeenCalledWith({
        where: { deletedAt: null, status: 'SCHEDULED', scheduledAt: { lte: NOW } },
        select: { id: true, scheduledAt: true },
      })
      expect(h.queue.add.mock.calls).toEqual([
        [
          RELEASE_PUBLISHING_JOBS.PUBLISH,
          { releaseId: RELEASE },
          {
            ...RELEASE_PUBLISHING_JOB_OPTIONS,
            jobId: `release-premiere-${RELEASE}-${MISSED.getTime()}`,
          },
        ],
        [
          RELEASE_PUBLISHING_JOBS.PUBLISH,
          { releaseId: OTHER },
          { ...RELEASE_PUBLISHING_JOB_OPTIONS, jobId: `release-premiere-${OTHER}-0` },
        ],
      ])
    })

    it('keeps queueing the rest and reports why when one premiere cannot be queued', async () => {
      h.prisma.release.findMany.mockResolvedValue([
        { id: RELEASE, scheduledAt: MISSED },
        { id: OTHER, scheduledAt: MISSED },
      ] as never)
      h.queue.add.mockRejectedValueOnce(new Error('Redis unavailable'))

      await expect(h.service.onApplicationBootstrap()).resolves.toBeUndefined()

      expect(h.queue.add).toHaveBeenCalledTimes(2)
      expect(h.warn).toHaveBeenCalledTimes(1)
      expect(h.warn).toHaveBeenCalledWith(expect.stringContaining(RELEASE))
      expect(h.warn).toHaveBeenCalledWith(expect.stringContaining('Redis unavailable'))
    })

    it('reports a non-Error queue failure by its text', async () => {
      h.prisma.release.findMany.mockResolvedValue([{ id: RELEASE, scheduledAt: MISSED }] as never)
      h.queue.add.mockRejectedValueOnce('connection reset')

      await h.service.onApplicationBootstrap()

      expect(h.warn).toHaveBeenCalledWith(expect.stringContaining('connection reset'))
    })
  })

  describe('publish timing', () => {
    beforeEach(() => {
      h.prisma.release.updateManyAndReturn.mockResolvedValue([SUMMARY] as never)
    })

    it('reads the timing of the owner’s live, undeleted release', async () => {
      h.prisma.release.findFirst.mockResolvedValue({ scheduledAt: null } as never)

      await h.service.publish(OWNER, RELEASE, VERSION)

      expect(h.prisma.release.findFirst).toHaveBeenCalledWith({
        where: { id: RELEASE, ownerArtistId: OWNER, deletedAt: null },
        select: { scheduledAt: true },
      })
    })

    it.each([
      { label: 'already passed', scheduledAt: new Date('2026-10-27T11:59:00.000Z') },
      { label: 'due this very moment', scheduledAt: NOW },
    ])('publishes right away when the premiere is $label', async ({ scheduledAt }) => {
      h.prisma.release.findFirst.mockResolvedValue({ scheduledAt } as never)

      await h.service.publish(OWNER, RELEASE, VERSION)

      expect(h.prisma.release.updateManyAndReturn).toHaveBeenCalledWith(
        expect.objectContaining({ data: { status: 'PUBLISHING' } }),
      )
      expect(h.queue.add).toHaveBeenCalledWith(
        RELEASE_PUBLISHING_JOBS.PUBLISH,
        { releaseId: RELEASE },
        { ...RELEASE_PUBLISHING_JOB_OPTIONS, jobId: `release-publish-${RELEASE}-${NOW.getTime()}` },
      )
    })
  })

  describe('cancelPremiere', () => {
    it('moves a scheduled release back to approved without touching what listeners see', async () => {
      h.tx.release.updateManyAndReturn.mockResolvedValue([SUMMARY] as never)

      await expect(h.service.cancelPremiere(OWNER, RELEASE, VERSION)).resolves.toBe(SUMMARY)

      expect(h.tx.release.updateManyAndReturn).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: RELEASE,
            ownerArtistId: OWNER,
            deletedAt: null,
            status: 'SCHEDULED',
            updatedAt: new Date(VERSION.expectedUpdatedAt),
          },
          data: { status: 'READY' },
        }),
      )
      expect(h.tx.release.findUniqueOrThrow).not.toHaveBeenCalled()
      expect(h.tracks.hideReleaseTracks).not.toHaveBeenCalled()
      expect(h.tracks.invalidateCatalogueCaches).not.toHaveBeenCalled()
      expect(h.albums.invalidateCatalogueCaches).not.toHaveBeenCalled()
    })

    it('refuses a premiere that changed or is no longer scheduled', async () => {
      h.tx.release.updateManyAndReturn.mockResolvedValue([])
      h.tx.release.findFirst.mockResolvedValue({ id: RELEASE } as never)

      const attempt = h.service.cancelPremiere(OWNER, RELEASE, VERSION)

      await expect(attempt).rejects.toBeInstanceOf(ConflictException)
      await expect(attempt).rejects.toThrow(RELEASE_ERRORS.CHANGED_OR_NOT_SCHEDULED)
    })
  })
})
