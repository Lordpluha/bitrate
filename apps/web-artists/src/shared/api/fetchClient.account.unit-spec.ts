import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  loadFetchClient,
  sentRequest,
  status,
  stubLocation,
} from './fetchClient.fixture'

const selection = vi.hoisted(() => ({ artist: vi.fn<() => string | null>() }))

vi.mock('@shared/auth/accountSelection', () => ({
  selectedRequestArtist: selection.artist,
}))

const accountChanged = { code: 'errors.artist_auth.account_changed' }
let location: ReturnType<typeof stubLocation>

beforeEach(() => {
  selection.artist.mockReturnValue('artist-7')
  location = stubLocation('/dashboard/releases')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

async function getMe(...responses: Response[]) {
  const loaded = await loadFetchClient(...responses)
  const result = await loaded.clientFetchClient.GET('/api/v1/artists/auth/me')
  return { ...loaded, result }
}

describe('clientFetchClient requests', () => {
  it('binds the request to the selected artist and sends JSON headers', async () => {
    const { fetchMock } = await getMe(status(200, {}))

    const request = sentRequest(fetchMock, 0)
    expect(request.headers.get('X-Artist-Account')).toBe('artist-7')
    expect(request.headers.get('Content-Type')).toBe('application/json')
    expect(request.headers.get('Accept-Language')).not.toBeNull()
  })

  it('sends no artist binding when no artist is selected', async () => {
    selection.artist.mockReturnValue(null)

    const { fetchMock } = await getMe(status(200, {}))

    expect(sentRequest(fetchMock, 0).headers.has('X-Artist-Account')).toBe(
      false,
    )
  })

  it('passes an ordinary response through without refreshing', async () => {
    const { fetchMock, result } = await getMe(status(200, { id: 'a' }))

    expect(result.data).toEqual({ id: 'a' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

describe('clientFetchClient account change', () => {
  it('reloads the workspace when the selected account has changed', async () => {
    await getMe(status(409, accountChanged))

    expect(location.replace).toHaveBeenCalledWith('/dashboard')
  })

  it('stays put on an ordinary conflict', async () => {
    await getMe(status(409, { code: 'errors.release.duplicate' }))

    expect(location.replace).not.toHaveBeenCalled()
  })

  it.each([
    ['an object without a code', { message: 'conflict' }],
    ['null', null],
    ['a string', 'account_changed'],
  ])('stays put when the conflict body is %s', async (_name, body) => {
    await getMe(status(409, body))

    expect(location.replace).not.toHaveBeenCalled()
  })

  it('stays put when the conflict body is not JSON', async () => {
    await getMe(new Response('conflict', { status: 409 }))

    expect(location.replace).not.toHaveBeenCalled()
  })

  it('stays put when no artist is selected', async () => {
    selection.artist.mockReturnValue(null)

    await getMe(status(409, accountChanged))

    expect(location.replace).not.toHaveBeenCalled()
  })

  it('ignores the account code on a successful response', async () => {
    await getMe(status(200, accountChanged))

    expect(location.replace).not.toHaveBeenCalled()
  })
})
