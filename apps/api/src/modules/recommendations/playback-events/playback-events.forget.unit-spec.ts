import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { PlaybackEventsService } from './playback-events.service'

const USER = '0199aee0-0000-7000-8000-000000000001'
const TRACK = '0199aee0-0000-7000-8000-000000000002'

describe('PlaybackEventsService.forget', () => {
  let prisma: PrismaMock
  let service: PlaybackEventsService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new PlaybackEventsService(prisma)
    prisma.playbackEvent.deleteMany.mockResolvedValue({ count: 3 })
  })

  it('deletes every playback event of the listener when their history is cleared', async () => {
    await service.forget(USER)

    expect(prisma.playbackEvent.deleteMany).toHaveBeenCalledWith({ where: { userId: USER } })
  })

  it('deletes only that track’s events when one track is removed from the history', async () => {
    await service.forget(USER, TRACK)

    expect(prisma.playbackEvent.deleteMany).toHaveBeenCalledWith({
      where: { userId: USER, trackId: TRACK },
    })
  })
})
