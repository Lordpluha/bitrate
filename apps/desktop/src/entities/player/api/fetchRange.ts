import type { BitratePlayerFetchRangeInput } from '@bitrate/player/contract'
import { ApiError } from '@/shared/api/ApiError'
import { getPlaySession } from './playSessions'
import { renditionUrl } from './renditionUrl'

/** The API refuses an expired or revoked session token with one of these. */
const REJECTED_TOKEN = new Set([401, 403])

const request = async (
  { trackId, bitrate, range, signal, encrypted }: BitratePlayerFetchRangeInput,
  renew: boolean,
) => {
  const { token } = await getPlaySession(trackId, renew)
  return fetch(renditionUrl(trackId, bitrate, token, encrypted), {
    credentials: 'include',
    headers: { Range: `bytes=${range[0]}-${range[1]}` },
    signal,
  })
}

/**
 * Bytes of one fragment for the streaming engine. A rejected token gets one fresh session and
 * a retry; any other failure reaches the engine, which falls back or reports it.
 */
export const fetchRange = async (input: BitratePlayerFetchRangeInput): Promise<ArrayBuffer> => {
  let response = await request(input, false)
  if (REJECTED_TOKEN.has(response.status)) response = await request(input, true)
  if (!response.ok) throw new ApiError(response.status, null)
  return response.arrayBuffer()
}
