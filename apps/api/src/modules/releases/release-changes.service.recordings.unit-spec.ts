import { beforeEach, describe, expect, it } from '@jest/globals'
import { ConflictException, NotFoundException } from '@nestjs/common'
import { RELEASE_ERRORS } from './errors'
import {
  ARTIST_ID,
  type ChangesHarness,
  createChangesHarness,
  liveDraft,
  RELEASE_ID,
} from './release-changes.service.fixtures'

describe('ReleaseChangesService.submit with recordings', () => {
  let h: ChangesHarness

  const submit = (input: object) =>
    h.service.submit(ARTIST_ID, RELEASE_ID, input as never, undefined)

  const rename = (id: string, title: string) => submit({ recordings: [{ id, title }] })

  const drafts = (...rows: object[]) =>
    h.tx.artistTrackDraft.findMany.mockResolvedValue(rows as never)

  /** The changes handed to `releaseChangeRequest.create`. */
  const createdChanges = () => {
    const [args] = h.tx.releaseChangeRequest.create.mock.calls[0] as unknown as [
      { data: { changes: { create: object[] } } },
    ]
    return args.data.changes.create
  }

  beforeEach(() => {
    h = createChangesHarness()
    drafts(liveDraft())
  })

  it('reads only live drafts uploaded into this release by its artist', async () => {
    drafts(liveDraft(), liveDraft({ id: 'draft-2', title: 'Dawn' }))

    await submit({
      recordings: [
        { id: 'draft-1', title: 'Night drive (Edit)' },
        { id: 'draft-2', title: 'Dusk' },
      ],
    })

    expect(h.tx.artistTrackDraft.findMany).toHaveBeenCalledWith({
      where: {
        id: { in: ['draft-1', 'draft-2'] },
        releaseId: RELEASE_ID,
        ownerArtistId: ARTIST_ID,
        deletedAt: null,
      },
      select: {
        id: true,
        title: true,
        sourceTrackId: true,
        publishedAs: {
          select: { track: { select: { deletedAt: true, moderationBlockedAt: true } } },
        },
      },
    })
  })

  it('queues one title change per recording, keyed by its draft', async () => {
    drafts(liveDraft({ id: 'draft-2', title: 'Dawn' }), liveDraft())

    await submit({
      recordings: [
        { id: 'draft-1', title: 'Night drive (Edit)' },
        { id: 'draft-2', title: 'Dusk' },
      ],
    })

    expect(createdChanges()).toEqual([
      {
        field: 'RECORDING_TITLE',
        draftId: 'draft-1',
        pendingTarget: 'RECORDING_TITLE:draft-1',
        previousValue: 'Night drive',
        proposedValue: 'Night drive (Edit)',
        releaseId: RELEASE_ID,
      },
      {
        field: 'RECORDING_TITLE',
        draftId: 'draft-2',
        pendingTarget: 'RECORDING_TITLE:draft-2',
        previousValue: 'Dawn',
        proposedValue: 'Dusk',
        releaseId: RELEASE_ID,
      },
    ])
  })

  it('queues the release title before recording titles', async () => {
    await submit({
      title: 'Second light',
      recordings: [{ id: 'draft-1', title: 'Night drive (Edit)' }],
    })

    expect(createdChanges()).toEqual([
      expect.objectContaining({ field: 'RELEASE_TITLE' }),
      expect.objectContaining({ field: 'RECORDING_TITLE' }),
    ])
  })

  it('answers 404 for a recording outside the release', async () => {
    await expect(rename('draft-9', 'Elsewhere')).rejects.toEqual(
      new NotFoundException(RELEASE_ERRORS.RECORDING_NOT_FOUND),
    )
    expect(h.tx.releaseChangeRequest.create).not.toHaveBeenCalled()
  })

  it.each([
    ['reused from a compilation source', { sourceTrackId: 'track-0' }],
    ['never published', { publishedAs: null }],
    ['published without a track', { publishedAs: { track: null } }],
    [
      'removed from the catalogue',
      { publishedAs: { track: { deletedAt: new Date(0), moderationBlockedAt: null } } },
    ],
    [
      'blocked by moderation',
      { publishedAs: { track: { deletedAt: null, moderationBlockedAt: new Date(0) } } },
    ],
  ])('refuses to rename a recording %s', async (_, overrides) => {
    drafts(liveDraft(overrides))

    await expect(rename('draft-1', 'Night drive (Edit)')).rejects.toEqual(
      new ConflictException(RELEASE_ERRORS.RECORDING_LOCKED),
    )
    expect(h.tx.releaseChangeRequest.create).not.toHaveBeenCalled()
  })

  it('refuses a recording title that equals the current one', async () => {
    await expect(rename('draft-1', 'Night drive')).rejects.toEqual(
      new ConflictException(RELEASE_ERRORS.CHANGE_UNCHANGED),
    )
  })
})
