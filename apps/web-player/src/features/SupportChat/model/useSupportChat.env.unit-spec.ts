import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeSupportClient, GUEST } from './useSupportChat.fixture'

vi.mock('@bitrate/support-core/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@bitrate/support-core/client')>()),
  createSupportClient: vi.fn(),
}))
vi.mock('@shared/api/client', () => ({ fetchWithAuthRefresh: vi.fn() }))

/** Loads the hook afresh, so it reads `NEXT_PUBLIC_API_URL` again, and renders it. */
const clientOptions = async () => {
  vi.resetModules()
  const { createSupportClient } = await import('@bitrate/support-core/client')
  const { fetchWithAuthRefresh } = await import('@shared/api/client')
  vi.mocked(createSupportClient).mockReturnValue(fakeSupportClient())
  const { useSupportChat } = await import('./useSupportChat')
  renderHook(() => useSupportChat(GUEST))
  return {
    options: vi.mocked(createSupportClient).mock.lastCall?.[0],
    fetchWithAuthRefresh,
  }
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

describe('useSupportChat API origin', () => {
  it('uses the configured origin without its trailing slash', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.test/')

    const { options, fetchWithAuthRefresh } = await clientOptions()

    expect(options).toEqual({
      baseUrl: 'https://api.example.test',
      fetch: fetchWithAuthRefresh,
    })
  })

  it('keeps an origin that has no trailing slash', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.test')

    const { options } = await clientOptions()

    expect(options?.baseUrl).toBe('https://api.example.test')
  })

  it('falls back to the same origin when none is configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', undefined)

    const { options } = await clientOptions()

    expect(options?.baseUrl).toBe('')
  })

  it('creates the client once for the life of the chat', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.test')
    vi.resetModules()
    const { createSupportClient } = await import('@bitrate/support-core/client')
    vi.mocked(createSupportClient).mockReturnValue(fakeSupportClient())
    const { useSupportChat } = await import('./useSupportChat')

    const { rerender } = renderHook(() => useSupportChat(GUEST))
    rerender()

    expect(createSupportClient).toHaveBeenCalledTimes(1)
  })
})
