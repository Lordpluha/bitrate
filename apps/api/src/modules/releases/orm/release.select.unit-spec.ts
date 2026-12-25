import { describe, expect, it } from '@jest/globals'
import { releaseReadinessSelect, releaseWorkspaceSelect } from './release.select'

const OWNER = 'artist-1'
const ACTIVE_DRAFTS = { ownerArtistId: OWNER, deletedAt: null }
const ACTIVE_TRACKS = { track: { deletedAt: null } }

describe('releaseReadinessSelect', () => {
  it("checks only the owner's live drafts and live linked tracks", () => {
    const select = releaseReadinessSelect(OWNER)

    expect(select.trackDrafts.where).toEqual(ACTIVE_DRAFTS)
    expect(select.tracks.where).toEqual(ACTIVE_TRACKS)
  })
})

describe('releaseWorkspaceSelect', () => {
  const select = releaseWorkspaceSelect(OWNER)

  it("lists only the owner's live drafts and counts the same set", () => {
    expect(select.trackDrafts.where).toEqual(ACTIVE_DRAFTS)
    expect(select._count.select.trackDrafts).toEqual({ where: ACTIVE_DRAFTS })
  })

  it('lists only live linked tracks and counts the same set', () => {
    expect(select.tracks.where).toEqual(ACTIVE_TRACKS)
    expect(select._count.select.tracks).toEqual({ where: ACTIVE_TRACKS })
  })

  it('scopes drafts to the artist it is built for', () => {
    expect(releaseWorkspaceSelect('artist-2').trackDrafts.where).toEqual({
      ownerArtistId: 'artist-2',
      deletedAt: null,
    })
  })
})
