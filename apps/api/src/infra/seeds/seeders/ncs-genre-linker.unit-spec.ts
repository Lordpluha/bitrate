import { beforeEach, describe, expect, it } from '@jest/globals'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { NcsGenreLinker } from './ncs-genre-linker'

describe('NcsGenreLinker', () => {
  let linker: NcsGenreLinker

  beforeEach(() => {
    resetPrismaMock()
    linker = new NcsGenreLinker(prismaMock)
    prismaMock.track.findMany.mockResolvedValue([{ id: 'song' }, { id: 'instrumental' }] as never)
  })

  it('links the song and its instrumental to the catalogue genre', async () => {
    prismaMock.genre.findFirst.mockResolvedValue({ id: 'dnb' } as never)
    await linker.link(' Drum & Bass ', 'artist-1', 'Night')
    expect(prismaMock.genre.findFirst).toHaveBeenCalledWith({
      where: {
        OR: [{ slug: 'drum-and-bass' }, { name: { equals: 'Drum & Bass', mode: 'insensitive' } }],
      },
      select: { id: true },
    })
    expect(prismaMock.genre.create).not.toHaveBeenCalled()
    expect(prismaMock.track.findMany).toHaveBeenCalledWith({
      where: { artistId: 'artist-1', title: { in: ['Night', 'Night (Instrumental)'] } },
      select: { id: true },
    })
    expect(prismaMock.trackGenre.createMany).toHaveBeenCalledWith({
      data: [
        { trackId: 'song', genreId: 'dnb' },
        { trackId: 'instrumental', genreId: 'dnb' },
      ],
      skipDuplicates: true,
    })
  })

  it('creates a genre the catalogue lacks, once per run', async () => {
    prismaMock.genre.findFirst.mockResolvedValue(null)
    prismaMock.genre.create.mockResolvedValue({ id: 'future-house' } as never)
    await linker.link('Future House', 'artist-1', 'One')
    await linker.link('Future House', 'artist-1', 'Two')
    expect(prismaMock.genre.create).toHaveBeenCalledTimes(1)
    expect(prismaMock.genre.create).toHaveBeenCalledWith({
      data: {
        slug: 'future-house',
        name: 'Future House',
        description: 'Discover Future House tracks, artists and releases.',
      },
      select: { id: true },
    })
    expect(prismaMock.trackGenre.createMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: [
          { trackId: 'song', genreId: 'future-house' },
          { trackId: 'instrumental', genreId: 'future-house' },
        ],
      }),
    )
  })

  it.each([undefined, '', ' !? '])('links nothing for the genre title %p', async (title) => {
    await linker.link(title, 'artist-1', 'Night')
    expect(prismaMock.genre.findFirst).not.toHaveBeenCalled()
    expect(prismaMock.genre.create).not.toHaveBeenCalled()
    expect(prismaMock.trackGenre.createMany).not.toHaveBeenCalled()
  })
})
