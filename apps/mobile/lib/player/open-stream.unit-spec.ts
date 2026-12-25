import { api } from '@/lib/api/client'

import { openStream } from './open-stream'
import { PlaybackError } from './playback-error'

jest.mock('@/lib/api/client', () => ({ api: { POST: jest.fn() } }))

const rendition = (bitrate: number, encrypted = false) => ({
  bitrate,
  codec: 'mp4a.40.2',
  size: 1,
  initRange: [0, 1],
  fragments: [],
  encryption: encrypted ? { scheme: 'cbcs' as const, keyId: 'k' } : null,
})

const session = (renditions = [rendition(128), rendition(256), rendition(320)]) => ({
  token: 'a b/c',
  manifest: { durationMs: 185_500, renditions },
})

function respondWith(status: number, data?: object) {
  jest.mocked(api.POST).mockResolvedValue({ data, response: new Response(null, { status }) } as never)
}

describe('openStream', () => {
  afterEach(() => {
    jest.mocked(api.POST).mockReset()
  })

  it('opens a play session for the track', async () => {
    respondWith(200, session())
    await openStream('t1')
    expect(api.POST).toHaveBeenCalledWith('/api/v1/tracks/{id}/play-sessions', {
      params: { path: { id: 't1' } },
      body: {},
    })
  })

  it('returns the capped rendition URL with the encoded token and the duration in seconds', async () => {
    respondWith(200, session())
    await expect(openStream('t1')).resolves.toEqual({
      url: 'https://api.test/api/v1/tracks/t1/cmaf/256?t=a%20b%2Fc',
      durationSec: 185.5,
    })
  })

  it.each<[number, object | undefined, PlaybackError['kind']]>([
    [404, undefined, 'not-ready'],
    [429, undefined, 'rate-limited'],
    [500, session(), 'failed'],
    [200, undefined, 'failed'],
  ])('rejects a %s answer as %s', async (status, data, kind) => {
    respondWith(status, data)
    const error = await openStream('t1').catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(PlaybackError)
    expect(error).toMatchObject({ kind })
  })

  it('rejects a track with only encrypted renditions as protected', async () => {
    respondWith(200, session([rendition(128, true), rendition(256, true)]))
    await expect(openStream('t1')).rejects.toMatchObject({ kind: 'protected' })
  })
})
