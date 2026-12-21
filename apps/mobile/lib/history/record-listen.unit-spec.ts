import { api } from '@/lib/api/client'

import { recordListen } from './record-listen'

jest.mock('@/lib/api/client', () => ({ api: { POST: jest.fn() } }))

function respondWith(status: number) {
  jest.mocked(api.POST).mockResolvedValue({ response: new Response(null, { status }) } as never)
}

describe('recordListen', () => {
  afterEach(() => {
    jest.mocked(api.POST).mockReset()
  })

  it('posts the track to the listening history', async () => {
    respondWith(201)
    await expect(recordListen('t1')).resolves.toBeUndefined()
    expect(api.POST).toHaveBeenCalledWith('/api/v1/history/tracks/{trackId}', { params: { path: { trackId: 't1' } } })
  })

  it('fails with the status of a refused request', async () => {
    respondWith(404)
    await expect(recordListen('t1')).rejects.toMatchObject({ status: 404 })
  })
})
