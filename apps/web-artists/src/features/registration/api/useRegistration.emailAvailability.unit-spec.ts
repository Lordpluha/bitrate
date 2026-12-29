import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkArtistEmailAvailability } from './useRegistration'

const fetchMock = vi.fn<typeof fetch>()

afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('checkArtistEmailAvailability', () => {
  it('asks the API about the address with the session cookie and returns its answer', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ available: false }), { status: 200 }),
    )

    await expect(checkArtistEmailAvailability('a+b@bitrate.me')).resolves.toBe(
      false,
    )
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(String(url)).toContain('email-availability?email=a%2Bb%40bitrate.me')
    expect(init).toMatchObject({ credentials: 'include' })
  })

  it('fails when the API cannot answer', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockResolvedValue(new Response('', { status: 503 }))

    await expect(
      checkArtistEmailAvailability('artist@bitrate.me'),
    ).rejects.toThrow('auth.registration.emailCheckFailed')
  })
})
