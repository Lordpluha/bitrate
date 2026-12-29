import { describe, expect, it } from 'vitest'
import {
  participantRoleLabels,
  releaseWorkspaceSchema,
} from './workspace.schema'
import { workspace } from './workspace.schema.fixture'

const acceptsCover = (cover: string | null) =>
  releaseWorkspaceSchema.safeParse({ ...workspace(), cover }).success

describe('participantRoleLabels', () => {
  it('labels every credit role', () => {
    expect(Object.keys(participantRoleLabels).sort()).toEqual(
      ['COMPOSER', 'LYRICIST', 'OTHER', 'PERFORMER', 'PRODUCER'].sort(),
    )
  })
})

describe('releaseWorkspaceSchema cover', () => {
  it.each([
    ['a same-origin path', '/media/covers/night.jpg'],
    ['an https URL', 'https://cdn.example.com/night.jpg'],
    ['an http URL', 'http://cdn.example.com/night.jpg'],
  ])('accepts %s', (_, cover) => {
    expect(acceptsCover(cover)).toBe(true)
  })

  it('accepts a release without a cover', () => {
    expect(acceptsCover(null)).toBe(true)
  })

  it.each([
    ['a protocol-relative URL', '//evil.example.com/night.jpg'],
    ['a script URL', 'javascript:alert(1)'],
    ['a data URL', 'data:image/png;base64,AAAA'],
    ['text that is no URL', 'night.jpg'],
  ])('refuses %s', (_, cover) => {
    expect(acceptsCover(cover)).toBe(false)
  })
})
