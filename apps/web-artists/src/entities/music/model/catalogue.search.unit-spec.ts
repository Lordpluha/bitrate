import { describe, expect, it } from 'vitest'
import {
  catalogueSearchSchema,
  trackStatuses,
  trackStatusLabels,
  trackVersionLabels,
  trackVersions,
} from './catalogue'

describe('catalogue labels', () => {
  it('names every track status', () => {
    expect(trackStatuses.map((status) => trackStatusLabels[status])).toEqual([
      'labels.trackStatus.draft',
      'labels.trackStatus.processing',
      'labels.trackStatus.ready',
      'labels.trackStatus.needsChanges',
      'labels.trackStatus.published',
      'labels.trackStatus.uploadFailed',
    ])
  })

  it('names every track version', () => {
    expect(trackVersions.map((version) => trackVersionLabels[version])).toEqual(
      [
        'labels.trackVersion.original',
        'labels.trackVersion.remaster',
        'labels.trackVersion.live',
        'labels.trackVersion.demo',
      ],
    )
  })
})

describe('catalogueSearchSchema', () => {
  const createdId = '019a0000-0000-7000-8000-000000000500'

  it('keeps a valid search', () => {
    expect(
      catalogueSearchSchema.parse({
        tab: 'releases',
        page: '3',
        q: 'wind',
        status: 'DRAFT',
        type: 'EP',
        sort: 'title',
        created: createdId,
      }),
    ).toEqual({
      tab: 'releases',
      page: 3,
      q: 'wind',
      status: 'DRAFT',
      type: 'EP',
      sort: 'title',
      created: createdId,
    })
  })

  it('accepts each known tab and sort', () => {
    expect(catalogueSearchSchema.parse({ tab: 'tracks' }).tab).toBe('tracks')
    expect(catalogueSearchSchema.parse({ sort: 'updated' }).sort).toBe(
      'updated',
    )
    expect(catalogueSearchSchema.parse({ sort: 'oldest' }).sort).toBe('oldest')
  })

  it('drops an unknown tab or sort instead of failing', () => {
    expect(catalogueSearchSchema.parse({ tab: 'drafts', sort: 'x' })).toEqual(
      {},
    )
  })

  it('accepts the first page and drops a page below it', () => {
    expect(catalogueSearchSchema.parse({ page: '1' }).page).toBe(1)
    expect(catalogueSearchSchema.parse({ page: '0' }).page).toBeUndefined()
    expect(catalogueSearchSchema.parse({ page: '1.5' }).page).toBeUndefined()
  })

  it('keeps a query up to 100 characters and drops a longer one', () => {
    expect(catalogueSearchSchema.parse({ q: 'a' }).q).toBe('a')
    expect(catalogueSearchSchema.parse({ q: 'a'.repeat(100) }).q).toHaveLength(
      100,
    )
    expect(
      catalogueSearchSchema.parse({ q: 'a'.repeat(101) }).q,
    ).toBeUndefined()
  })

  it('drops a created id that is not a uuid', () => {
    expect(
      catalogueSearchSchema.parse({ created: 'track-1' }).created,
    ).toBeUndefined()
  })
})
