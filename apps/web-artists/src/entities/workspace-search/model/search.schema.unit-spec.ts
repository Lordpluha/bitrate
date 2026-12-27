import { describe, expect, it } from 'vitest'
import { workspaceSearchSchema } from './search.schema'

const id = '019a0000-0000-7000-8000-000000000201'
const release = { id, title: 'Night Signal', type: 'EP', status: 'DRAFT' }
const track = { id, title: 'Intro', status: 'READY', releaseId: null }

describe('workspaceSearchSchema', () => {
  it('keeps every field of matched releases and tracks', () => {
    const body = { releases: [release], tracks: [track] }
    expect(workspaceSearchSchema.parse(body)).toEqual(body)
  })

  it('accepts every release type and track status the API reports', () => {
    const releases = ['SINGLE', 'EP', 'ALBUM', 'COMPILATION'].map((type) => ({
      ...release,
      type,
    }))
    const statuses = [
      'DRAFT',
      'PROCESSING',
      'READY',
      'NEEDS_CHANGES',
      'PUBLISHED',
      'UPLOAD_FAILED',
    ]
    for (const status of statuses) {
      expect(
        workspaceSearchSchema.safeParse({
          releases: releases.slice(0, 4),
          tracks: [{ ...track, status, releaseId: id }],
        }).success,
      ).toBe(true)
    }
  })

  it('rejects a release of an unknown type or with a malformed id', () => {
    for (const bad of [
      { ...release, type: 'MIXTAPE' },
      { ...release, id: 'nope' },
    ]) {
      expect(
        workspaceSearchSchema.safeParse({ releases: [bad], tracks: [] })
          .success,
      ).toBe(false)
    }
  })

  it('rejects a track of an unknown status or with a malformed release id', () => {
    for (const bad of [
      { ...track, status: 'GONE' },
      { ...track, releaseId: 'nope' },
    ]) {
      expect(
        workspaceSearchSchema.safeParse({ releases: [], tracks: [bad] })
          .success,
      ).toBe(false)
    }
  })

  it('rejects more than five releases or tracks', () => {
    expect(
      workspaceSearchSchema.safeParse({
        releases: Array(6).fill(release),
        tracks: [],
      }).success,
    ).toBe(false)
    expect(
      workspaceSearchSchema.safeParse({
        releases: [],
        tracks: Array(6).fill(track),
      }).success,
    ).toBe(false)
  })
})
