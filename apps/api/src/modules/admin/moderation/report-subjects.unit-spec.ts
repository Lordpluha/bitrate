import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { SUBJECT_RESOLVERS } from './report-subjects'

const TITLE_SELECT = { id: true, title: true, deletedAt: true }
const USERNAME_SELECT = { id: true, username: true, deletedAt: true }

/** Runs the resolver registered for `kind`, failing loudly when none is. */
const resolve = (kind: string, prisma: PrismaMock, id: string) => {
  const resolver = SUBJECT_RESOLVERS.get(kind)
  if (!resolver) throw new Error(`no resolver for ${kind}`)
  return resolver(prisma, id)
}

describe('SUBJECT_RESOLVERS', () => {
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
  })

  it('reads a track by its id with only the title fields', async () => {
    prisma.track.findUnique.mockResolvedValue(null)

    await resolve('track', prisma, 'track-7')

    expect(prisma.track.findUnique).toHaveBeenCalledWith({
      where: { id: 'track-7' },
      select: TITLE_SELECT,
    })
  })

  it('reads an album by its id with only the title fields', async () => {
    prisma.album.findUnique.mockResolvedValue(null)

    await resolve('album', prisma, 'album-7')

    expect(prisma.album.findUnique).toHaveBeenCalledWith({
      where: { id: 'album-7' },
      select: TITLE_SELECT,
    })
  })

  it('reads a playlist by its id with only the title fields', async () => {
    prisma.playlist.findUnique.mockResolvedValue(null)

    await resolve('playlist', prisma, 'playlist-7')

    expect(prisma.playlist.findUnique).toHaveBeenCalledWith({
      where: { id: 'playlist-7' },
      select: TITLE_SELECT,
    })
  })

  it('reads an artist by its id with only the username fields', async () => {
    prisma.artist.findUnique.mockResolvedValue(null)

    const subject = await resolve('artist', prisma, 'artist-7')

    expect(subject).toBeNull()
    expect(prisma.artist.findUnique).toHaveBeenCalledWith({
      where: { id: 'artist-7' },
      select: USERNAME_SELECT,
    })
  })

  it('reads a user by its id with only the username fields', async () => {
    prisma.user.findUnique.mockResolvedValue(null)

    const subject = await resolve('user', prisma, 'user-7')

    expect(subject).toBeNull()
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'user-7' },
      select: USERNAME_SELECT,
    })
  })
})
