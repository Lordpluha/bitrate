import { USER_SETTINGS_DEFAULTS } from '@common/user-settings'
import { beforeEach, describe, expect, it } from '@jest/globals'
import { PUBLIC_TRACK_WHERE } from '@modules/tracks/orm'
import { BadRequestException } from '@nestjs/common'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { MeService } from './me.service'

const USER_ID = 'user-1'
const DEVICE_ID = '00000000-0000-0000-0000-000000000001'
const TRACK_ID = '00000000-0000-0000-0000-000000000002'
const ARTIST_SELECT = { select: { id: true, username: true, avatar: true } }

describe('MeService settings and player state', () => {
  let prisma: PrismaMock
  let service: MeService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new MeService(prisma)
  })

  it('reads the settings of the requesting user only', async () => {
    const settings = { userId: USER_ID }
    prisma.userSettings.upsert.mockResolvedValue(settings as never)

    await expect(service.getSettings(USER_ID)).resolves.toBe(settings)
    expect(prisma.userSettings.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: USER_ID }, update: {} }),
    )
  })

  it('stores updated settings for the requesting user on top of the defaults', async () => {
    const saved = { userId: USER_ID, autoplay: false }
    prisma.userSettings.upsert.mockResolvedValue(saved as never)

    await expect(service.updateSettings(USER_ID, { autoplay: false })).resolves.toBe(saved)
    expect(prisma.userSettings.upsert).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      create: { userId: USER_ID, ...USER_SETTINGS_DEFAULTS, autoplay: false },
      update: { autoplay: false },
    })
  })

  it('loads the player with its device, current track and ordered queue', async () => {
    const state = { userId: USER_ID }
    prisma.playerState.findUnique.mockResolvedValue(state as never)

    await expect(service.getPlayer(USER_ID)).resolves.toBe(state)
    expect(prisma.playerState.findUnique).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      include: {
        device: true,
        currentTrack: { include: { artist: ARTIST_SELECT } },
        queue: {
          orderBy: { position: 'asc' },
          include: { track: { include: { artist: ARTIST_SELECT } } },
        },
      },
    })
  })

  it('updates the player without lookups when no device or track is given', async () => {
    const state = { userId: USER_ID, isPlaying: true }
    prisma.playerState.upsert.mockResolvedValue(state as never)

    await expect(service.updatePlayer(USER_ID, { isPlaying: true })).resolves.toBe(state)
    expect(prisma.playerDevice.findFirst).not.toHaveBeenCalled()
    expect(prisma.track.findFirst).not.toHaveBeenCalled()
    expect(prisma.playerState.upsert).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      create: { userId: USER_ID, isPlaying: true },
      update: { isPlaying: true },
      include: { device: true, currentTrack: true },
    })
  })

  it('rejects a device that does not belong to the user', async () => {
    prisma.playerDevice.findFirst.mockResolvedValue(null)

    await expect(service.updatePlayer(USER_ID, { deviceId: DEVICE_ID })).rejects.toThrow(
      BadRequestException,
    )
    expect(prisma.playerDevice.findFirst).toHaveBeenCalledWith({
      where: { id: DEVICE_ID, userId: USER_ID },
    })
    expect(prisma.playerState.upsert).not.toHaveBeenCalled()
  })

  it('accepts an owned device and a playable track', async () => {
    prisma.playerDevice.findFirst.mockResolvedValue({ id: DEVICE_ID } as never)
    prisma.track.findFirst.mockResolvedValue({ id: TRACK_ID } as never)
    const state = { userId: USER_ID, deviceId: DEVICE_ID }
    prisma.playerState.upsert.mockResolvedValue(state as never)
    const dto = { deviceId: DEVICE_ID, currentTrackId: TRACK_ID }

    await expect(service.updatePlayer(USER_ID, dto)).resolves.toBe(state)
    expect(prisma.track.findFirst).toHaveBeenCalledWith({
      where: { id: TRACK_ID, ...PUBLIC_TRACK_WHERE },
    })
    expect(prisma.playerState.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ create: { userId: USER_ID, ...dto }, update: dto }),
    )
  })

  it('rejects a track that is not ready for playback', async () => {
    prisma.track.findFirst.mockResolvedValue(null)

    await expect(service.updatePlayer(USER_ID, { currentTrackId: TRACK_ID })).rejects.toThrow(
      BadRequestException,
    )
    expect(prisma.playerState.upsert).not.toHaveBeenCalled()
  })
})
