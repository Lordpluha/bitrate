import { describe, expect, it } from 'vitest'
import { track } from '../__tests__/track.fixture'
import { playerDeviceSchema, serverPlayerSchema } from './connect.schemas'

describe('serverPlayerSchema', () => {
  it('keeps the saved track, position, queue and modes', () => {
    const saved = {
      currentTrack: track('a'),
      positionMs: 5_000,
      queue: [{ track: track('a') }, { track: track('b') }],
      repeatMode: 'track',
      shuffle: true,
    }

    expect(serverPlayerSchema.parse(saved)).toEqual(saved)
  })

  it('keeps the "context" repeat mode and falls back to "off" for an unknown one', () => {
    const base = {
      currentTrack: null,
      positionMs: 0,
      queue: [],
      shuffle: false,
    }

    expect(
      serverPlayerSchema.parse({ ...base, repeatMode: 'context' })?.repeatMode,
    ).toBe('context')
    expect(
      serverPlayerSchema.parse({ ...base, repeatMode: 'forever' })?.repeatMode,
    ).toBe('off')
  })

  it('accepts null before anything was played', () => {
    expect(serverPlayerSchema.parse(null)).toBeNull()
  })
})

describe('playerDeviceSchema', () => {
  it('parses a device with its last-seen time as a date', () => {
    expect(
      playerDeviceSchema.parse({
        id: 'device-1',
        isActive: true,
        lastSeenAt: '2026-12-01T10:00:00.000Z',
        name: 'Living room',
        type: 'speaker',
      }),
    ).toEqual({
      id: 'device-1',
      isActive: true,
      lastSeenAt: new Date('2026-12-01T10:00:00.000Z'),
      name: 'Living room',
      type: 'speaker',
    })
  })

  it('rejects an unknown device type', () => {
    expect(
      playerDeviceSchema.safeParse({
        id: 'device-1',
        isActive: false,
        lastSeenAt: '2026-12-01T10:00:00.000Z',
        name: 'Toaster',
        type: 'toaster',
      }).success,
    ).toBe(false)
  })
})
