import { beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import type { PromotionProfileInput } from '../dtos'
import { PROMOTION_ERRORS } from '../promotion.errors'
import { PromotionProfileService } from './promotion-profile.service'

const ARTIST = 'a0000000-0000-7000-8000-000000000001'

const SELECT = {
  goal: true,
  channels: true,
  weeklyHours: true,
  countries: true,
  audience: true,
  voiceWords: true,
  voiceExamples: true,
  voiceForm: true,
  updatedAt: true,
}

const input: PromotionProfileInput = {
  goal: 'FOLLOWERS',
  channels: ['INSTAGRAM'],
  weeklyHours: 3,
  countries: ['UA'],
  audience: 'Indie fans',
  voiceWords: ['warm'],
  voiceExamples: [],
  voiceForm: 'FEMININE',
}

const stored = { ...input, updatedAt: new Date('2026-08-01T00:00:00Z') }

describe('PromotionProfileService', () => {
  let service: PromotionProfileService

  beforeEach(() => {
    resetPrismaMock()
    service = new PromotionProfileService(prismaMock)
  })

  describe('get', () => {
    it("reads only the artist's own profile fields", async () => {
      prismaMock.artistPromotionProfile.findUnique.mockResolvedValue(stored as never)
      await service.get(ARTIST)
      expect(prismaMock.artistPromotionProfile.findUnique).toHaveBeenCalledWith({
        where: { artistId: ARTIST },
        select: SELECT,
      })
    })

    it('returns the stored profile', async () => {
      prismaMock.artistPromotionProfile.findUnique.mockResolvedValue(stored as never)
      await expect(service.get(ARTIST)).resolves.toBe(stored)
    })

    it('requires a profile before anything reads it', async () => {
      prismaMock.artistPromotionProfile.findUnique.mockResolvedValue(null)
      const result = service.get(ARTIST)
      await expect(result).rejects.toBeInstanceOf(NotFoundException)
      await expect(result).rejects.toThrow(PROMOTION_ERRORS.PROFILE_REQUIRED)
    })
  })

  describe('save', () => {
    it('creates or replaces the whole profile of that artist', async () => {
      prismaMock.artistPromotionProfile.upsert.mockResolvedValue(stored as never)
      await expect(service.save(ARTIST, input)).resolves.toBe(stored)
      expect(prismaMock.artistPromotionProfile.upsert).toHaveBeenCalledWith({
        where: { artistId: ARTIST },
        create: { artistId: ARTIST, ...input },
        update: input,
        select: SELECT,
      })
    })
  })
})
