import { jest } from '@jest/globals'
import { makeProcessingAttemptRecorderMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { AudioProcessingConsumer } from '../../audio-processing.consumer'

/** A consumer wired to fresh collaborator doubles, as each consumer spec needs. */
export function buildConsumerHarness() {
  resetPrismaMock()
  const prisma = prismaMock
  const storage = {
    upload: jest.fn().mockResolvedValue('key' as never),
    deletePrefix: jest.fn().mockResolvedValue(undefined as never),
  }
  const deadLetterQueue = { add: jest.fn().mockResolvedValue(undefined as never) }
  const recorder = makeProcessingAttemptRecorderMock()
  const notifications = { trackPublished: jest.fn().mockResolvedValue(undefined as never) }
  const releasePublishing = { add: jest.fn().mockResolvedValue(undefined as never) }
  const config = { get: () => undefined }

  prisma.track.updateMany.mockResolvedValue({ count: 1 } as never)
  prisma.track.count.mockResolvedValue(1)
  prisma.releaseTrack.findFirst.mockResolvedValue(null as never)

  const consumer = new AudioProcessingConsumer(
    prisma,
    storage as never,
    deadLetterQueue as never,
    recorder,
    notifications as never,
    releasePublishing as never,
    config as never,
  )

  return { consumer, prisma, storage, deadLetterQueue, recorder, notifications, releasePublishing }
}

export type ConsumerHarness = ReturnType<typeof buildConsumerHarness>
