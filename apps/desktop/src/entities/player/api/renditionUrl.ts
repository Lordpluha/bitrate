/**
 * The URL of one CMAF rendition file of a track, authorised by a play-session token. The API
 * serves the clear rendition unless the encrypted one is asked for (ADR-0077).
 */
export const renditionUrl = (trackId: string, bitrate: number, token: string, encrypted = false) =>
  `/api/v1/tracks/${encodeURIComponent(trackId)}/cmaf/${bitrate}?t=${encodeURIComponent(token)}${
    encrypted ? '&encrypted=1' : ''
  }`
