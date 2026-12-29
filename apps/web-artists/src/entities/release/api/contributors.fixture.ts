import { clientFetchClient } from '@shared/api/fetchClient'
import { vi } from 'vitest'

export const id = '019a0000-0000-7000-8000-000000000200'
export const contributorId = '10af9f3e-2c5c-486b-9374-c67f8b556683'
export const otherId = '2b4c6d8e-1f3a-4b5c-8d7e-9f0a1b2c3d4e'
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

export const participant = {
  id: contributorId,
  displayName: 'Johnny Joestar',
  roles: ['PERFORMER', 'PRODUCER'],
}

export type FetchMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE'

/** Stubs one fetch-client method with a response of the given status and body. */
export function respond(
  method: FetchMethod,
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
