import { createI18n } from '@shared/i18n'
import { describe, expect, it } from 'vitest'
import { catalogueSortLabels } from './sort'

const { t } = createI18n({ locale: 'en' })

describe('catalogueSortLabels', () => {
  it('offers every catalogue order in the filter menu', () => {
    expect(Object.keys(catalogueSortLabels)).toEqual([
      'updated',
      'title',
      'oldest',
    ])
  })

  it.each([
    ['updated', 'Recently updated', 'Sorted by recently updated'],
    ['title', 'Title A–Z', 'Sorted by title'],
    ['oldest', 'Oldest updated', 'Sorted by oldest updated'],
  ] as const)(
    'labels the %s order and its footer note',
    (sort, label, note) => {
      const keys = catalogueSortLabels[sort]

      expect(t(keys.label)).toBe(label)
      expect(t(keys.note)).toBe(note)
    },
  )
})
