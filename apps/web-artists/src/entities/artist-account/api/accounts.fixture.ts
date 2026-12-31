import { clientFetchClient } from '@shared/api/fetchClient'
import { vi } from 'vitest'

export const savedArtistId = 'artist-1'
export const savedAccountsKey = [
  'artist-account',
  savedArtistId,
  'saved-accounts',
] as const

export const otherAccountId = '019a0000-0000-7000-8000-000000000301'

export const savedAccounts = {
  accounts: [
    {
      id: '019a0000-0000-7000-8000-000000000300',
      username: 'stone.ocean',
      avatar: null,
      current: true,
    },
    {
      id: otherAccountId,
      username: 'golden.wind',
      avatar: 'https://cdn.bitrate.me/avatar.webp',
      current: false,
    },
  ],
  limit: 3,
}

type Method = 'GET' | 'POST' | 'DELETE'

/** Resolves one client method with the given body in `data`, whatever the status. */
export function respondAccounts(method: Method, status: number, data: unknown) {
  return vi.spyOn(clientFetchClient, method).mockResolvedValue({
    data,
    error: undefined,
    response: new Response(null, { status }),
  } as never)
}

/** Replaces the page location so navigation can be observed. */
export function stubLocation() {
  const location = { assign: vi.fn(), replace: vi.fn() }
  vi.stubGlobal('location', location)
  return location
}
