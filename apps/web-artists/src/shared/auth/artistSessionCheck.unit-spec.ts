import { describe, expect, it, vi } from 'vitest'
import type { ArtistSessionResult } from './artistSession.types'
import { artistSessionCheck } from './artistSessionCheck'

const session = vi.hoisted(() => ({
  getArtistSession: vi.fn<() => Promise<ArtistSessionResult>>(),
}))
vi.mock('./getArtistSession', () => session)

describe('artist session check', () => {
  it('asks the server for the session', async () => {
    const result: ArtistSessionResult = {
      status: 'authenticated',
      artist: {
        id: 'ce14c750-95c6-4f17-a22a-5a08d0c7f777',
        username: 'Test artist',
        avatar: null,
      },
    }
    session.getArtistSession.mockResolvedValue(result)
    expect(await artistSessionCheck.load()).toEqual(result)
    expect(session.getArtistSession).toHaveBeenCalledTimes(1)
    artistSessionCheck.clear()
  })
})
