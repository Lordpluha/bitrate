import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { settingsQuery } from './settingsQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const settings = {
  language: 'en',
  streamingQuality: 'high',
  normalizeVolume: true,
  autoplay: false,
  explicitContent: true,
  privateSession: false,
  showListeningActivity: true,
  followersVisible: false,
  publicPlaylistsOnProfile: true,
}

const answer = (data: unknown, status = 200): FetchResult => ({
  data,
  response: new Response(null, { status }),
})

const load = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(settingsQuery)

describe('settingsQuery', () => {
  it("loads the listener's settings", async () => {
    api.GET.mockResolvedValue(answer(settings))
    await expect(load()).resolves.toEqual(settings)
    expect(api.GET).toHaveBeenCalledWith('/api/v1/me/settings')
  })

  it('accepts settings without a language', async () => {
    const { language: _language, ...withoutLanguage } = settings
    api.GET.mockResolvedValue(answer(withoutLanguage))
    await expect(load()).resolves.toEqual(withoutLanguage)
  })

  it('rejects an unknown streaming quality', async () => {
    api.GET.mockResolvedValue(answer({ ...settings, streamingQuality: 'lossless' }))
    await expect(load()).rejects.toThrow()
  })

  it('rejects settings with a missing switch', async () => {
    const { autoplay: _autoplay, ...broken } = settings
    api.GET.mockResolvedValue(answer(broken))
    await expect(load()).rejects.toThrow()
  })

  it('fails with the API status when loading is refused', async () => {
    api.GET.mockResolvedValue(answer(undefined, 500))
    await expect(load()).rejects.toMatchObject({ status: 500 })
  })

  it('is cached under the settings key', () => {
    expect(settingsQuery.queryKey).toEqual(['settings'])
  })
})
