import { describe, expect, it } from 'vitest'
import {
  contributorResultSchema,
  contributorSchema,
  participantSchema,
} from './contributor.schema'

const PARTICIPANT_ID = '3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a5b'

const release = {
  id: '9a8b7c6d-5e4f-4a3b-9c2d-1e0f9a8b7c6d',
  title: 'Night Drive',
  type: 'SINGLE',
  status: 'DRAFT',
  upc: null,
  scheduledAt: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-02T10:00:00.000Z',
}

function issuesOf(input: unknown): string[] {
  const result = contributorSchema.safeParse(input)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('contributorSchema', () => {
  it('accepts a named contributor and trims the name', () => {
    expect(
      contributorSchema.parse({ displayName: '  Ada  ', roles: ['PRODUCER'] }),
    ).toEqual({ displayName: 'Ada', roles: ['PRODUCER'] })
  })

  it('refuses a name made only of spaces', () => {
    expect(issuesOf({ displayName: '   ', roles: ['PERFORMER'] })).toHaveLength(
      1,
    )
  })

  it('accepts a name of 255 characters and refuses 256', () => {
    expect(
      issuesOf({ displayName: 'a'.repeat(255), roles: ['PERFORMER'] }),
    ).toEqual([])
    expect(
      issuesOf({ displayName: 'a'.repeat(256), roles: ['PERFORMER'] }),
    ).toHaveLength(1)
  })

  it('accepts every role once', () => {
    const roles = ['PERFORMER', 'PRODUCER', 'COMPOSER', 'LYRICIST', 'OTHER']
    expect(issuesOf({ displayName: 'Ada', roles })).toEqual([])
  })

  it('requires at least one role', () => {
    expect(issuesOf({ displayName: 'Ada', roles: [] })).toHaveLength(1)
  })

  it('refuses a repeated role', () => {
    expect(
      issuesOf({ displayName: 'Ada', roles: ['PRODUCER', 'PRODUCER'] }),
    ).toHaveLength(1)
  })

  it('refuses unknown fields', () => {
    expect(
      issuesOf({ displayName: 'Ada', roles: ['OTHER'], id: PARTICIPANT_ID }),
    ).toHaveLength(1)
  })
})

describe('participantSchema', () => {
  it('accepts a contributor with its id', () => {
    const value = { id: PARTICIPANT_ID, displayName: 'Ada', roles: ['OTHER'] }
    expect(participantSchema.parse(value)).toEqual(value)
  })

  it('requires a UUID id', () => {
    expect(
      participantSchema.safeParse({
        id: 'not-a-uuid',
        displayName: 'Ada',
        roles: ['OTHER'],
      }).success,
    ).toBe(false)
  })
})

describe('contributorResultSchema', () => {
  it('keeps the release and the participant', () => {
    const value = {
      release,
      participant: {
        id: PARTICIPANT_ID,
        displayName: 'Ada',
        roles: ['COMPOSER'],
      },
    }
    expect(contributorResultSchema.parse(value)).toEqual(value)
  })

  it('refuses a participant without an id', () => {
    const value = {
      release,
      participant: { displayName: 'Ada', roles: ['COMPOSER'] },
    }
    expect(contributorResultSchema.safeParse(value).success).toBe(false)
  })
})
