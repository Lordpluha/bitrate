import { describe, expect, it } from 'vitest'
import { notificationPreferencesSchema } from './preferences'

describe('notificationPreferencesSchema', () => {
  it('keeps the categories the workspace shows', () => {
    expect(
      notificationPreferencesSchema.parse({
        mutedInApp: ['REVIEW', 'DELIVERY'],
      }),
    ).toEqual({ mutedInApp: ['REVIEW', 'DELIVERY'] })
  })

  it('drops the TASKS category the API still keeps', () => {
    expect(
      notificationPreferencesSchema.parse({
        mutedInApp: ['TASKS', 'DELIVERY', 'TASKS'],
      }),
    ).toEqual({ mutedInApp: ['DELIVERY'] })
  })

  it('rejects an unknown category', () => {
    expect(
      notificationPreferencesSchema.safeParse({ mutedInApp: ['MARKETING'] })
        .success,
    ).toBe(false)
  })
})
