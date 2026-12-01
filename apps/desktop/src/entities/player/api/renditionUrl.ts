/** The URL of one CMAF rendition file of a track, authorised by a play-session token. */
export const renditionUrl = (trackId: string, bitrate: number, token: string) =>
  `/api/v1/tracks/${encodeURIComponent(trackId)}/cmaf/${bitrate}?t=${encodeURIComponent(token)}`
