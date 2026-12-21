import { describe, expect, it } from 'vitest'
import { advancedRelease, draftRelease } from './guardedWrite'

const id = '019a0000-0000-7000-8000-000000000200'
const otherId = '2b4c6d8e-1f3a-4b5c-8d7e-9f0a1b2c3d4e'
const expectedUpdatedAt = '2026-10-05T14:50:30.438Z'
const release = {
  id,
  title: 'Steel Ball Run',
  type: 'SINGLE',
  status: 'DRAFT',
  upc: null,
  scheduledAt: null,
  createdAt: '2026-10-05T14:50:30.366Z',
  updatedAt: '2026-10-05T14:50:31.000Z',
}

describe('advancedRelease', () => {
  it('returns this release when its version is newer', () => {
    expect(advancedRelease(release, id, expectedUpdatedAt)).toEqual(release)
  })

  it('rejects a body that is not a release', () => {
    expect(advancedRelease({ id }, id, expectedUpdatedAt)).toBeUndefined()
  })

  it('rejects another release', () => {
    expect(
      advancedRelease({ ...release, id: otherId }, id, expectedUpdatedAt),
    ).toBeUndefined()
  })

  it.each([
    ['the same', expectedUpdatedAt],
    ['an older', '2026-10-05T14:50:29.000Z'],
  ])('rejects %s version', (_label, updatedAt) => {
    expect(
      advancedRelease({ ...release, updatedAt }, id, expectedUpdatedAt),
    ).toBeUndefined()
  })
})

describe('draftRelease', () => {
  it('returns this release back in draft', () => {
    expect(draftRelease(release, id)).toEqual(release)
  })

  it('rejects a body that is not a release', () => {
    expect(draftRelease({ id, status: 'DRAFT' }, id)).toBeUndefined()
  })

  it('rejects another release in draft', () => {
    expect(draftRelease({ ...release, id: otherId }, id)).toBeUndefined()
  })

  it('rejects this release when it is not a draft', () => {
    expect(draftRelease({ ...release, status: 'READY' }, id)).toBeUndefined()
  })
})
