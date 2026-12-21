import { describe, expect, it } from 'vitest'
import { meSettings } from './hooks.fixtures'
import {
  meSettingsSchema,
  notificationsSchema,
  subscriptionSchema,
  updateMeSettingsSchema,
} from './me.schemas'

const notification = {
  body: 'New album out',
  createdAt: '2026-11-23T10:00:00.000Z',
  id: 'n1',
  payload: null,
  readAt: null,
  title: 'Release',
  type: 'FRIEND_ACCEPTED',
  userId: 'u1',
}

const subscription = {
  plan: 'PREMIUM_FAMILY',
  status: 'PAST_DUE',
  userId: 'u1',
}

describe('meSettingsSchema', () => {
  it.each(['automatic', 'low', 'normal', 'high', 'very-high'])(
    'accepts the %s streaming quality',
    (streamingQuality) => {
      expect(
        meSettingsSchema.parse({ ...meSettings, streamingQuality })
          .streamingQuality,
      ).toBe(streamingQuality)
    },
  )
})

describe('updateMeSettingsSchema', () => {
  it('keeps the settings a user may change', () => {
    expect(updateMeSettingsSchema.parse({ autoplay: false })).toEqual({
      autoplay: false,
    })
  })

  it('drops the fields the server owns', () => {
    expect(
      updateMeSettingsSchema.parse({
        updatedAt: '2026-11-23T10:00:00.000Z',
        userId: 'u1',
      }),
    ).toEqual({})
  })
})

describe('notificationsSchema', () => {
  it('reads a page of notifications with their dates', () => {
    const page = notificationsSchema.parse({
      data: [notification],
      limit: 20,
      page: 1,
      total: 1,
      unread: 1,
    })

    expect(page).toEqual({
      data: [
        {
          ...notification,
          createdAt: new Date('2026-11-23T10:00:00.000Z'),
        },
      ],
      limit: 20,
      page: 1,
      total: 1,
      unread: 1,
    })
  })

  it.each([
    'NEW_RELEASE',
    'PLAYLIST_UPDATE',
    'FOLLOW',
    'SYSTEM',
    'FRIEND_REQUEST',
    'FRIEND_ACCEPTED',
  ])('accepts a %s notification', (type) => {
    const page = notificationsSchema.parse({
      data: [{ ...notification, type }],
      limit: 20,
      page: 1,
      total: 1,
      unread: 0,
    })

    expect(page.data[0]?.type).toBe(type)
  })

  it('rejects a page without its counters', () => {
    expect(notificationsSchema.safeParse({ data: [] }).success).toBe(false)
  })
})

describe('subscriptionSchema', () => {
  it('reads a subscription with its period dates', () => {
    expect(
      subscriptionSchema.parse({
        ...subscription,
        currentPeriodEnd: '2026-12-23T10:00:00.000Z',
      }),
    ).toEqual({
      ...subscription,
      currentPeriodEnd: new Date('2026-12-23T10:00:00.000Z'),
    })
  })

  it.each(['FREE', 'PREMIUM_INDIVIDUAL', 'PREMIUM_DUO', 'PREMIUM_FAMILY'])(
    'accepts the %s plan',
    (plan) => {
      expect(subscriptionSchema.parse({ ...subscription, plan }).plan).toBe(
        plan,
      )
    },
  )

  it.each(['ACTIVE', 'PAST_DUE', 'CANCELED', 'EXPIRED'])(
    'accepts the %s status',
    (status) => {
      expect(subscriptionSchema.parse({ ...subscription, status }).status).toBe(
        status,
      )
    },
  )
})
