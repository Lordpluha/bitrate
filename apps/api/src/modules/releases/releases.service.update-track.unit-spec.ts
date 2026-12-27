import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common'
import { untypedSpy } from '@test/mocks'
import { RELEASE_ERRORS } from './errors'
import { GENRE_OPTION_SELECT } from './orm'
import { lockOwnedDraft } from './release-draft-lock'
import {
  createReleasesHarness,
  ID,
  OWNER,
  type ReleasesHarness,
  TRACK_ID,
  uniqueViolation,
  VERSION,
} from './releases.service.fixtures'

jest.mock('./release-draft-lock', () => ({ lockOwnedDraft: jest.fn() }))

const LOCKED = { id: ID, title: 'Locked draft' }
const TRACK = { id: TRACK_ID, title: 'Intro', isrc: 'USRC17607839' }
const AMBIENT = { id: 'g-ambient', slug: 'ambient', name: 'Ambient' }
const HOUSE = { id: 'g-house', slug: 'house', name: 'House' }
const OWNED_TRACK = { id: TRACK_ID, releaseId: ID, ownerArtistId: OWNER, deletedAt: null }

describe('ReleasesService.updateTrack', () => {
  let h: ReleasesHarness

  const update = (input: object) =>
    h.service.updateTrack(OWNER, ID, TRACK_ID, { expectedUpdatedAt: VERSION, ...input } as never)

  beforeEach(() => {
    h = createReleasesHarness()
    jest.mocked(lockOwnedDraft).mockReset()
    jest.mocked(lockOwnedDraft).mockResolvedValue(LOCKED as never)
    h.tx.artistTrackDraft.findFirst.mockResolvedValue({ sourceTrackId: null } as never)
    h.tx.artistTrackDraft.updateManyAndReturn.mockResolvedValue([TRACK] as never)
    h.tx.genre.findMany.mockResolvedValue([AMBIENT, HOUSE] as never)
  })

  it('locks the draft, writes the supplied fields of an owned recording and returns both', async () => {
    await expect(update({ title: 'Intro', isrc: 'USRC17607839' })).resolves.toEqual({
      release: LOCKED,
      track: TRACK,
    })

    expect(untypedSpy(lockOwnedDraft)).toHaveBeenCalledWith(h.tx, OWNER, ID, VERSION)
    expect(h.tx.artistTrackDraft.findFirst).toHaveBeenCalledWith({
      where: OWNED_TRACK,
      select: { sourceTrackId: true },
    })
    expect(h.tx.artistTrackDraft.updateManyAndReturn).toHaveBeenCalledWith({
      where: OWNED_TRACK,
      data: { title: 'Intro', isrc: 'USRC17607839' },
      select: { id: true, title: true, isrc: true },
    })
  })

  it('leaves omitted fields and genres untouched', async () => {
    await update({})

    const [args] = h.tx.artistTrackDraft.updateManyAndReturn.mock.calls[0] ?? []
    expect(args?.data).toEqual({})
    expect(h.tx.genre.findMany).not.toHaveBeenCalled()
    expect(h.tx.artistTrackDraftGenre.deleteMany).not.toHaveBeenCalled()
    expect(h.tx.artistTrackDraftGenre.createMany).not.toHaveBeenCalled()
  })

  it('still updates when the recording lookup finds nothing', async () => {
    h.tx.artistTrackDraft.findFirst.mockResolvedValue(null)

    await expect(update({ title: 'Intro' })).resolves.toEqual({ release: LOCKED, track: TRACK })
  })

  it('refuses to edit a catalogue recording of a compilation', async () => {
    h.tx.artistTrackDraft.findFirst.mockResolvedValue({ sourceTrackId: 'catalogue-1' } as never)

    await expect(update({ title: 'Intro' })).rejects.toEqual(
      new ConflictException(RELEASE_ERRORS.COMPILATION_TRACK_LOCKED),
    )
    expect(h.tx.artistTrackDraft.updateManyAndReturn).not.toHaveBeenCalled()
  })

  it('reports a recording outside the draft as not found', async () => {
    h.tx.artistTrackDraft.updateManyAndReturn.mockResolvedValue([] as never)

    await expect(update({ title: 'Intro' })).rejects.toEqual(
      new NotFoundException(RELEASE_ERRORS.RECORDING_NOT_FOUND),
    )
  })

  it('turns a duplicate ISRC into a conflict', async () => {
    h.tx.artistTrackDraft.updateManyAndReturn.mockRejectedValue(uniqueViolation())

    await expect(update({ isrc: 'USRC17607839' })).rejects.toEqual(
      new ConflictException('This ISRC is already used by another recording'),
    )
  })

  it('replaces the genres with the catalogue ones and returns them alphabetically', async () => {
    const result = await update({ genreIds: [HOUSE.id, AMBIENT.id] })

    expect(result).toEqual({ release: LOCKED, track: { ...TRACK, genres: [AMBIENT, HOUSE] } })
    expect(h.tx.genre.findMany).toHaveBeenCalledWith({
      where: { id: { in: [HOUSE.id, AMBIENT.id] } },
      select: GENRE_OPTION_SELECT,
      orderBy: { name: 'asc' },
    })
    expect(h.tx.artistTrackDraftGenre.deleteMany).toHaveBeenCalledWith({
      where: { draftId: TRACK_ID },
    })
    expect(h.tx.artistTrackDraftGenre.createMany).toHaveBeenCalledWith({
      data: [
        { draftId: TRACK_ID, genreId: AMBIENT.id },
        { draftId: TRACK_ID, genreId: HOUSE.id },
      ],
    })
  })

  it('rejects an unknown genre before writing anything', async () => {
    h.tx.genre.findMany.mockResolvedValue([AMBIENT] as never)

    await expect(update({ genreIds: [AMBIENT.id, 'g-missing'] })).rejects.toEqual(
      new BadRequestException(RELEASE_ERRORS.GENRE_UNKNOWN),
    )
    expect(h.tx.artistTrackDraft.updateManyAndReturn).not.toHaveBeenCalled()
  })
})
