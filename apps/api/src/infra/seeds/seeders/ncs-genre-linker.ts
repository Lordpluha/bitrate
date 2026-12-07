import { genreSlug } from '@common/genres'
import type { PrismaClient } from '@prisma/client'

/**
 * Links imported NCS tracks to the genre NCS lists for the song. The genre is looked up by
 * slug or name and created when the catalogue does not have it yet, so seeded data carries the
 * real NCS genre ("Future House") rather than a broader or random one.
 */
export class NcsGenreLinker {
  /** Genre IDs by NCS genre title, so each title costs one lookup per run. */
  private readonly genreIds = new Map<string, Promise<string | null>>()

  constructor(private readonly prisma: PrismaClient) {}

  /** Tags the song's tracks (the original and its instrumental) with its NCS genre. */
  async link(title: string | undefined, artistId: string, songName: string): Promise<void> {
    const genreId = title ? await this.genreId(title.trim()) : null
    if (!genreId) return
    const tracks = await this.prisma.track.findMany({
      where: { artistId, title: { in: [songName, `${songName} (Instrumental)`] } },
      select: { id: true },
    })
    await this.prisma.trackGenre.createMany({
      data: tracks.map((track) => ({ trackId: track.id, genreId })),
      skipDuplicates: true,
    })
  }

  private genreId(title: string): Promise<string | null> {
    let pending = this.genreIds.get(title)
    if (!pending) {
      pending = this.findOrCreate(title)
      this.genreIds.set(title, pending)
    }
    return pending
  }

  private async findOrCreate(title: string): Promise<string | null> {
    const slug = genreSlug(title)
    if (!slug) return null
    const existing = await this.prisma.genre.findFirst({
      where: { OR: [{ slug }, { name: { equals: title, mode: 'insensitive' } }] },
      select: { id: true },
    })
    if (existing) return existing.id
    const created = await this.prisma.genre.create({
      data: { slug, name: title, description: `Discover ${title} tracks, artists and releases.` },
      select: { id: true },
    })
    return created.id
  }
}
