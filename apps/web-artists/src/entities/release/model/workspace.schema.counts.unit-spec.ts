import { describe, expect, it } from 'vitest'
import { releaseWorkspaceSchema } from './workspace.schema'
import {
  participant,
  track,
  trackDraft,
  workspace,
} from './workspace.schema.fixture'

const second = '019a0000-0000-7000-8000-000000000399'

const accepts = (overrides: Record<string, unknown>) =>
  releaseWorkspaceSchema.safeParse({ ...workspace(), ...overrides }).success

describe('releaseWorkspaceSchema counts', () => {
  it('accepts counts that cover every listed track and participant', () => {
    expect(
      accepts({
        trackCount: 2,
        trackDrafts: [trackDraft, { ...trackDraft, id: second }],
        tracks: [track],
        participantCount: 1,
        participants: [participant],
      }),
    ).toBe(true)
  })

  it('refuses a track count below the drafts it lists', () => {
    expect(
      accepts({
        trackCount: 1,
        trackDrafts: [trackDraft, { ...trackDraft, id: second }],
      }),
    ).toBe(false)
  })

  it('refuses a track count below the published tracks it lists', () => {
    expect(
      accepts({
        trackCount: 1,
        trackDrafts: [trackDraft],
        tracks: [track, { ...track, id: second, position: 2 }],
      }),
    ).toBe(false)
  })

  it('refuses a participant count below the participants it lists', () => {
    expect(
      accepts({
        trackCount: 5,
        participantCount: 0,
        participants: [participant],
      }),
    ).toBe(false)
  })
})
