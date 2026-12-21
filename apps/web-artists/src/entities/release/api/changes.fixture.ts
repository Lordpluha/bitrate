import { clientFetchClient } from '@shared/api/fetchClient'
import { vi } from 'vitest'

export const releaseId = '019a0000-0000-7000-8000-000000000200'
export const requestId = '019a0000-0000-7000-8000-000000000300'
export const otherId = '019a0000-0000-7000-8000-000000000999'
const createdAt = '2026-10-05T14:50:30.366Z'

export const change = {
  id: '019a0000-0000-7000-8000-000000000400',
  requestId,
  field: 'RELEASE_TITLE' as const,
  recordingId: null,
  previousValue: 'Old title',
  proposedValue: 'New title',
  status: 'PENDING' as const,
  reason: null,
  decidedAt: null,
  createdAt,
}

export const changeRequest = {
  id: requestId,
  releaseId,
  message: null,
  closedAt: null,
  createdAt,
  changes: [change],
}

/** Stubs one JSON client method with a response of this status and body. */
export function respond(status: number, body: unknown, method: 'GET' | 'POST') {
  return vi.spyOn(clientFetchClient, method).mockResolvedValue({
    data: status < 400 ? body : undefined,
    error: status < 400 ? undefined : body,
    response: new Response(null, { status }),
  } as never)
}
