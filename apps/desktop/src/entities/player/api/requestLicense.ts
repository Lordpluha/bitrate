import type { BitratePlayerLicenseInput } from '@bitrate/player/contract'
import { ApiError } from '@/shared/api/ApiError'
import { getPlaySession } from './playSessions'

/** Answers the ClearKey licence request a CDM emits for an encrypted rendition. */
export const requestLicense = async ({
  trackId,
  message,
  signal,
}: BitratePlayerLicenseInput): Promise<ArrayBuffer> => {
  const { token } = await getPlaySession(trackId)
  const response = await fetch(
    `/api/v1/tracks/${encodeURIComponent(trackId)}/license?t=${encodeURIComponent(token)}`,
    {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: message,
      signal,
    },
  )
  if (!response.ok) throw new ApiError(response.status, null)
  return response.arrayBuffer()
}
