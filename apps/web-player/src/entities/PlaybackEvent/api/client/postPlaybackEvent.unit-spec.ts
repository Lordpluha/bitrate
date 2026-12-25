import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PlaybackEventBody } from '@/entities/PlaybackEvent/model/playbackEvent.types'

const api = vi.hoisted(() => ({ POST: vi.fn() }))

vi.mock('@shared/api/client', () => ({ clientFetchClient: api }))

import { ApiRequestError } from '@shared/api/errors'
import { postPlaybackEvent } from './postPlaybackEvent'

const body: PlaybackEventBody = {
  clientPlayId: '0199aee0-0000-7000-8000-000000000003',
  trackId: '0199aee0-0000-7000-8000-000000000002',
  startedAt: '2026-11-23T10:00:00.000Z',
  endedAt: '2026-11-23T10:03:00.000Z',
  listenedMs: 180_000,
  endReason: 'COMPLETED',
  source: 'OTHER',
}

const answer = (status: number) => ({
  response: new Response(null, { status }),
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe('postPlaybackEvent', () => {
  it('sends the finished play as an ordinary request', async () => {
    api.POST.mockResolvedValue(answer(201))

    await expect(postPlaybackEvent({ body })).resolves.toBeUndefined()

    expect(api.POST).toHaveBeenCalledWith('/api/v1/me/playback-events', {
      body,
    })
  })

  it('lets the request outlive a closing tab when asked', async () => {
    api.POST.mockResolvedValue(answer(201))

    await postPlaybackEvent({ body, keepalive: true })

    expect(api.POST).toHaveBeenCalledWith('/api/v1/me/playback-events', {
      body,
      keepalive: true,
    })
  })

  it('fails with the API status when the report is rejected', async () => {
    api.POST.mockResolvedValue(answer(500))

    const error = await postPlaybackEvent({ body }).catch(
      (reason: unknown) => reason,
    )

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({ status: 500 })
  })
})
