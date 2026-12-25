import { describe, expect, it } from '@jest/globals'
import {
  UpdatePlayerSchema,
  UpdateQueueSchema,
  UpdateSettingsSchema,
  UpsertDeviceSchema,
} from './dtos'

const UUID = '018f47a2-7b5d-7cc3-8d25-8aa38e5f4ea2'

describe('UpdateSettingsSchema', () => {
  it.each(['en', 'pt-BR', 'abcdefghij'])('accepts the language %s', (language) => {
    expect(UpdateSettingsSchema.safeParse({ language }).success).toBe(true)
  })

  it.each(['e', 'abcdefghijk'])('rejects the language %s', (language) => {
    expect(UpdateSettingsSchema.safeParse({ language }).success).toBe(false)
  })

  it.each(['automatic', 'low', 'normal', 'high', 'very-high'])(
    'accepts the streaming quality %s',
    (streamingQuality) => {
      expect(UpdateSettingsSchema.safeParse({ streamingQuality }).success).toBe(true)
    },
  )

  it('rejects an unknown streaming quality', () => {
    expect(UpdateSettingsSchema.safeParse({ streamingQuality: 'lossless' }).success).toBe(false)
  })
})

describe('UpdatePlayerSchema', () => {
  it('keeps every player field it accepts', () => {
    const state = {
      deviceId: UUID,
      currentTrackId: UUID,
      contextType: 'album',
      contextId: UUID,
      positionMs: 1500,
      isPlaying: true,
      shuffle: false,
      repeatMode: 'track',
    }

    expect(UpdatePlayerSchema.parse(state)).toEqual(state)
  })

  it.each(['playlist', 'album', 'artist', 'queue'])('accepts the context %s', (contextType) => {
    expect(UpdatePlayerSchema.safeParse({ contextType }).success).toBe(true)
  })

  it.each(['off', 'context', 'track'])('accepts the repeat mode %s', (repeatMode) => {
    expect(UpdatePlayerSchema.safeParse({ repeatMode }).success).toBe(true)
  })

  it('accepts a position at the start of the track', () => {
    expect(UpdatePlayerSchema.safeParse({ positionMs: 0 }).success).toBe(true)
  })

  it.each([
    ['a non-uuid device', { deviceId: 'device-1' }],
    ['an unknown context', { contextType: 'podcast' }],
    ['a negative position', { positionMs: -1 }],
    ['a fractional position', { positionMs: 1.5 }],
    ['a non-boolean playing flag', { isPlaying: 'yes' }],
    ['an unknown repeat mode', { repeatMode: 'all' }],
  ])('rejects %s', (_label, state) => {
    expect(UpdatePlayerSchema.safeParse(state).success).toBe(false)
  })
})

describe('UpdateQueueSchema', () => {
  it('keeps a queue of up to 500 tracks', () => {
    const trackIds = Array.from({ length: 500 }, () => UUID)

    expect(UpdateQueueSchema.parse({ trackIds })).toEqual({ trackIds })
    expect(UpdateQueueSchema.safeParse({ trackIds: [UUID] }).success).toBe(true)
  })

  it('rejects a queue longer than 500 tracks', () => {
    const trackIds = Array.from({ length: 501 }, () => UUID)

    expect(UpdateQueueSchema.safeParse({ trackIds }).success).toBe(false)
  })

  it('requires the track list', () => {
    expect(UpdateQueueSchema.safeParse({}).success).toBe(false)
  })
})

describe('UpsertDeviceSchema', () => {
  it('keeps a valid device', () => {
    const device = { id: UUID, name: 'Kitchen speaker', type: 'speaker', isActive: true }

    expect(UpsertDeviceSchema.parse(device)).toEqual(device)
  })

  it.each(['web', 'desktop', 'mobile', 'speaker', 'other'])('accepts the type %s', (type) => {
    expect(UpsertDeviceSchema.safeParse({ name: 'Device', type }).success).toBe(true)
  })

  it.each([
    ['a one-character name', 'A', true],
    ['a 100-character name', 'a'.repeat(100), true],
    ['an empty name', '', false],
    ['a 101-character name', 'a'.repeat(101), false],
  ])('handles %s', (_label, name, valid) => {
    expect(UpsertDeviceSchema.safeParse({ name, type: 'web' }).success).toBe(valid)
  })

  it.each([
    ['without a name', { type: 'web' }],
    ['without a type', { name: 'Device' }],
    ['with an unknown type', { name: 'Device', type: 'tv' }],
  ])('rejects a device %s', (_label, device) => {
    expect(UpsertDeviceSchema.safeParse(device).success).toBe(false)
  })
})
