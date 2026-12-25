import { clientFetchClient } from '@shared/api/fetchClient'
import type { UploadResponse } from '@shared/api/uploadForm'
import { vi } from 'vitest'

export const id = '019a0000-0000-7000-8000-000000000300'
export const otherReleaseId = '019a0000-0000-7000-8000-000000000301'
export const trackId = '10af9f3e-2c5c-486b-9374-c67f8b556683'
export const otherTrackId = '2b4c6d8e-1f3a-4b5c-8d7e-9f0a1b2c3d4e'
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

export const track = {
  id: trackId,
  title: 'Tusk',
  hasAudio: true,
  audioFileName: 'tusk.flac',
  audioSizeBytes: 1024,
}

export const audioFile = () =>
  new File(['audio'], 'tusk.flac', { type: 'audio/flac' })
export const coverFile = () =>
  new File(['img'], 'cover.png', { type: 'image/png' })

export type JsonMethod = 'PUT' | 'PATCH' | 'DELETE'

/** Stubs one JSON fetch-client method with a response of the given status and body. */
export function respond(
  method: JsonMethod,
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

/** The result `uploadForm` resolves with for a status and body. */
export function uploaded(status: number, data: unknown): UploadResponse {
  return { status, ok: status >= 200 && status < 300, data }
}
