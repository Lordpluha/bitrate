import { describe, expect, it, vi } from 'vitest'

const { getPlaySession } = vi.hoisted(() => ({ getPlaySession: vi.fn() }))
vi.mock('./playSessions', () => ({ getPlaySession }))

import { fetchRange } from './fetchRange'
import { positionStore } from './positionStore'
import { requestLicense } from './requestLicense'
import { streamingTransport } from './streamingTransport'

const manifest = { version: 1, timescale: 48_000, durationTicks: 0, durationMs: 0, renditions: [] }

describe('streamingTransport', () => {
  it('resolves the manifest of the track session', async () => {
    getPlaySession.mockResolvedValueOnce({ manifest, token: 'token-a' })

    await expect(streamingTransport.resolveManifest('track-a')).resolves.toBe(manifest)
    expect(getPlaySession).toHaveBeenCalledWith('track-a')
  })

  it('authorises the fallback URL with the token of the last resolved session', async () => {
    getPlaySession.mockResolvedValueOnce({ manifest, token: 'token-b' })
    await streamingTransport.resolveManifest('track-b')

    expect(streamingTransport.renditionUrl({ trackId: 'track-b', bitrate: 192 })).toBe(
      '/api/v1/tracks/track-b/cmaf/192?t=token-b',
    )
  })

  it('uses a placeholder token for a track with no session yet', () => {
    expect(streamingTransport.renditionUrl({ trackId: 'track-none', bitrate: 128 })).toBe(
      '/api/v1/tracks/track-none/cmaf/128?t=pending',
    )
  })

  it('exposes the byte, licence and position transports with credentialed media', () => {
    expect(streamingTransport.fetchRange).toBe(fetchRange)
    expect(streamingTransport.requestLicense).toBe(requestLicense)
    expect(streamingTransport.positions).toBe(positionStore)
    expect(streamingTransport.crossOrigin).toBe('use-credentials')
  })
})
