import { clientFetchClient } from '@shared/api/fetchClient'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { vi } from 'vitest'
import type { ArtistProfile } from '../model/profile.schema'

export const artistId = 'artist-1'
export const profileKey = ['releases', artistId, 'profile'] as const
export const expectedUpdatedAt = '2026-10-05T14:50:30.000Z'

/** A profile the API saved after the version the editor started from. */
export const savedProfile: ArtistProfile = {
  id: '019a0000-0000-7000-8000-000000000300',
  username: 'stone.ocean',
  email: 'artist@bitrate.me',
  bio: null,
  country: 'UA',
  socials: {},
  avatar: null,
  backgroundImage: null,
  verified: false,
  twoFactorEnabled: false,
  emailVerified: true,
  locale: 'en',
  updatedAt: '2026-10-05T14:50:31.000Z',
}

type Method = 'GET' | 'PATCH' | 'DELETE' | 'PUT'

/** Resolves one client method like openapi-fetch does: a body in `data` or in `error`. */
export function respond(method: Method, status: number, body: unknown) {
  return vi.spyOn(clientFetchClient, method).mockResolvedValue({
    data: status < 400 ? body : undefined,
    error: status < 400 ? undefined : body,
    response: new Response(null, { status }),
  } as never)
}

/** Makes one client method fail before any response arrives. */
export function failNetwork(method: Method) {
  return vi
    .spyOn(clientFetchClient, method)
    .mockRejectedValue(new TypeError('Failed to fetch'))
}

export function renderAccountHook<Result>(hook: () => Result) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(hook, { wrapper })
  return { result, queryClient }
}
