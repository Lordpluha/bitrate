import { NS } from '@infra/cache/cache.constants'
import { CacheService } from '@infra/cache/cache.service'
import { PrismaService } from '@infra/prisma/prisma.service'
import { ArtistsService } from '@modules/artists/artists.service'
import { Injectable, NotFoundException } from '@nestjs/common'
import { RECOMMENDATION_ERRORS } from '../errors'
import { personalCacheKeys } from '../serving/recommendation-cache-keys'
import type { SaveTastePickerInput } from './dtos/save-taste-picker.dto'

const PICKER_GENRES = 40
const PICKER_ARTISTS = 30

/** The onboarding taste picker (docs/specs/recommendations.md, stage 2, AC-8). */
@Injectable()
export class TastePickerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly artists: ArtistsService,
    private readonly cache: CacheService,
  ) {}

  async options(userId: string, genreSlugs: readonly string[]) {
    const [onboarding, picked, followed, genres, artists] = await Promise.all([
      this.prisma.tasteOnboarding.findUnique({ where: { userId }, select: { status: true } }),
      this.prisma.tasteGenre.findMany({ where: { userId }, select: { genreId: true } }),
      this.prisma.userFollowedArtist.findMany({ where: { userId }, select: { artistId: true } }),
      this.prisma.genre.findMany({
        orderBy: [{ tracks: { _count: 'desc' } }, { name: 'asc' }],
        take: PICKER_GENRES,
        select: { id: true, slug: true, name: true, color: true, cover: true },
      }),
      this.prisma.artist.findMany({
        where: {
          deletedAt: null,
          ...(genreSlugs.length
            ? { genres: { some: { genre: { slug: { in: [...genreSlugs] } } } } }
            : {}),
        },
        orderBy: [{ monthlyListeners: 'desc' }, { verified: 'desc' }, { id: 'asc' }],
        take: PICKER_ARTISTS,
        select: { id: true, username: true, avatar: true, verified: true },
      }),
    ])
    return {
      status: onboarding?.status ?? ('PENDING' as const),
      genres,
      artists,
      pickedGenreIds: picked.map(({ genreId }) => genreId),
      followedArtistIds: followed.map(({ artistId }) => artistId),
    }
  }

  /** Replaces the picked genres, follows the picked artists and marks the picker done. */
  async save(userId: string, { genreIds, artistIds }: SaveTastePickerInput) {
    const uniqueGenres = [...new Set(genreIds)]
    const found = await this.prisma.genre.count({ where: { id: { in: uniqueGenres } } })
    if (found !== uniqueGenres.length) {
      throw new NotFoundException(RECOMMENDATION_ERRORS.ENTITY_NOT_FOUND)
    }
    /* following goes through its owner; an unknown artist is a 404 before anything is saved */
    for (const artistId of new Set(artistIds)) await this.artists.follow(userId, artistId)

    await this.prisma.$transaction([
      this.prisma.tasteGenre.deleteMany({ where: { userId, genreId: { notIn: uniqueGenres } } }),
      this.prisma.tasteGenre.createMany({
        data: uniqueGenres.map((genreId) => ({ userId, genreId })),
        skipDuplicates: true,
      }),
      this.prisma.tasteOnboarding.upsert({
        where: { userId },
        create: { userId, status: 'DONE' },
        update: { status: 'DONE' },
      }),
    ])
    await Promise.all(
      personalCacheKeys(userId).map((key) => this.cache.del(NS.RECOMMENDATIONS, key)),
    )
  }

  /** Records that the listener skipped the picker; a saved picker stays saved. */
  async skip(userId: string) {
    await this.prisma.tasteOnboarding.upsert({
      where: { userId },
      create: { userId, status: 'SKIPPED' },
      update: {},
    })
  }
}
