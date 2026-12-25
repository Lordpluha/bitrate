import { clientFetchClient } from '@shared/api/fetchClient'
import { expect, vi } from 'vitest'

export const id = '019a0000-0000-7000-8000-000000000400'
export const otherReleaseId = '019a0000-0000-7000-8000-000000000401'
export const trackId = '10af9f3e-2c5c-486b-9374-c67f8b556683'
export const otherTrackId = '2b4c6d8e-1f3a-4b5c-8d7e-9f0a1b2c3d4e'
export const contributorId = '3c5d7e9f-2a4b-4c6d-8e0f-1a2b3c4d5e6f'
export const expectedUpdatedAt = '2026-10-05T14:50:30.438Z'

export const release = {
  id,
  title: 'Steel Ball Run',
  type: 'SINGLE',
  status: 'DRAFT',
  upc: null,
  scheduledAt: null,
  createdAt: '2026-10-05T14:50:30.366Z',
  updatedAt: '2026-10-05T14:50:31.000Z',
}

/** The same release, not advanced past the version the write expected. */
export const staleRelease = { ...release, updatedAt: expectedUpdatedAt }
export const foreignRelease = { ...release, id: otherReleaseId }

export type RightsMethod = 'PUT' | 'PATCH' | 'POST'

/** Stubs one fetch-client method with a response of the given status and body. */
export function respond(
  method: RightsMethod,
  status: number,
  data: unknown,
  error?: unknown,
) {
  return vi.spyOn(clientFetchClient, method).mockResolvedValue({
    data,
    error,
    response: new Response(null, { status }),
  } as never)
}

/** The request options every rights write sends for this release. */
export function requestFor(
  body: unknown,
  path: Record<string, string> = { id },
) {
  return {
    params: { path },
    body,
    signal: expect.any(AbortSignal),
  }
}
