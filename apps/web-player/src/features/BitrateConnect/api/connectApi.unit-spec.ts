import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '@/shared/api/errors'
import { track } from '../__tests__/track.fixture'

type FetchResult = { data?: unknown; response: Response }

const client = vi.hoisted(() => ({
  GET: vi.fn<(path: string) => Promise<FetchResult>>(),
  POST: vi.fn<
    (path: string, init: { body: unknown }) => Promise<FetchResult>
  >(),
  PUT: vi.fn<(path: string, init: { body: unknown }) => Promise<FetchResult>>(),
}))
vi.mock('@shared/api/client', () => ({ clientFetchClient: client }))

import {
  getServerPlayer,
  registerDevice,
  saveServerPlayer,
  saveServerQueue,
} from './connectApi'

const reply = (status: number, data?: unknown): FetchResult => ({
  data,
  response: new Response(null, { status }),
})

const device = (id: string) => ({
  id,
  isActive: false,
  lastSeenAt: '2026-12-01T00:00:00.000Z',
  name: 'Chrome on Linux',
  type: 'web',
})

const sentBodies = () => client.POST.mock.calls.map(([, init]) => init.body)

describe('registerDevice', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('upserts the saved id as a web device and returns the stored id', async () => {
    client.POST.mockResolvedValue(reply(200, device('device-1')))

    await expect(
      registerDevice({ id: 'device-1', isActive: true, name: 'Chrome' }),
    ).resolves.toBe('device-1')
    expect(client.POST).toHaveBeenCalledWith('/api/v1/me/player/devices', {
      body: { id: 'device-1', isActive: true, name: 'Chrome', type: 'web' },
    })
  })

  it('leaves out an unknown id and an unset active flag', async () => {
    client.POST.mockResolvedValue(reply(201, device('new-id')))

    await expect(registerDevice({ id: null, name: 'Firefox' })).resolves.toBe(
      'new-id',
    )
    expect(sentBodies()).toEqual([{ name: 'Firefox', type: 'web' }])
  })

  it('sends an explicit inactive flag', async () => {
    client.POST.mockResolvedValue(reply(200, device('device-1')))

    await registerDevice({ id: null, isActive: false, name: 'Safari' })

    expect(sentBodies()).toEqual([
      { isActive: false, name: 'Safari', type: 'web' },
    ])
  })

  it('registers again without the id when the saved device was removed', async () => {
    client.POST.mockResolvedValueOnce(reply(404)).mockResolvedValueOnce(
      reply(201, device('fresh')),
    )

    await expect(
      registerDevice({ id: 'gone', isActive: true, name: 'Edge' }),
    ).resolves.toBe('fresh')
    expect(sentBodies()).toEqual([
      { id: 'gone', isActive: true, name: 'Edge', type: 'web' },
      { isActive: true, name: 'Edge', type: 'web' },
    ])
  })

  it('fails on a 404 for a device registered without an id', async () => {
    client.POST.mockResolvedValue(reply(404))

    await expect(registerDevice({ id: null, name: 'Edge' })).rejects.toEqual(
      new ApiRequestError('Failed to register this device', 404),
    )
    expect(client.POST).toHaveBeenCalledTimes(1)
  })

  it('fails on other errors without retrying', async () => {
    client.POST.mockResolvedValue(reply(500))

    await expect(
      registerDevice({ id: 'device-1', name: 'Edge' }),
    ).rejects.toBeInstanceOf(ApiRequestError)
    expect(client.POST).toHaveBeenCalledTimes(1)
  })
})

describe('getServerPlayer', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('parses the saved player', async () => {
    client.GET.mockResolvedValue(
      reply(200, {
        currentTrack: track('a'),
        positionMs: 1_000,
        queue: [{ track: track('a') }],
        repeatMode: 'track',
        shuffle: true,
      }),
    )

    const player = await getServerPlayer()

    expect(client.GET).toHaveBeenCalledWith('/api/v1/me/player')
    expect(player?.currentTrack?.id).toBe('a')
    expect(player?.positionMs).toBe(1_000)
    expect(player?.repeatMode).toBe('track')
  })

  it('is null when nothing was saved', async () => {
    client.GET.mockResolvedValue(reply(200, undefined))

    await expect(getServerPlayer()).resolves.toBeNull()
  })

  it('fails when the request fails', async () => {
    client.GET.mockResolvedValue(reply(500, null))

    await expect(getServerPlayer()).rejects.toEqual(
      new ApiRequestError('Failed to load the saved player', 500),
    )
  })
})

describe('saving the player and queue', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('puts the player state', async () => {
    client.PUT.mockResolvedValue(reply(200))
    const body = { deviceId: 'device-1', isPlaying: true }

    await saveServerPlayer(body)

    expect(client.PUT).toHaveBeenCalledWith('/api/v1/me/player', { body })
  })

  it('puts the queue', async () => {
    client.PUT.mockResolvedValue(reply(204))
    const body = { trackIds: ['a', 'b'] }

    await saveServerQueue(body)

    expect(client.PUT).toHaveBeenCalledWith('/api/v1/me/player/queue', {
      body,
    })
  })

  it('fails when a save is rejected', async () => {
    client.PUT.mockResolvedValue(reply(400))

    await expect(saveServerPlayer({ isPlaying: false })).rejects.toEqual(
      new ApiRequestError('Failed to save the player', 400),
    )
    await expect(saveServerQueue({ trackIds: [] })).rejects.toEqual(
      new ApiRequestError('Failed to save the queue', 400),
    )
  })
})
