import type { BitratePlayerStreaming } from '@bitrate/player/contract'
import { fetchRange } from './fetchRange'
import { getPlaySession } from './playSessions'
import { positionStore } from './positionStore'
import { renditionUrl } from './renditionUrl'
import { requestLicense } from './requestLicense'

/** Placeholder token for the native fallback URL before a session exists; the API rejects it. */
const NO_SESSION = 'pending'

const tokens = new Map<string, string>()

/**
 * Everything `<bitrate-player>` needs to stream: manifests and play sessions, byte ranges,
 * ClearKey licences and remembered positions. The native-file fallback URL needs a token
 * synchronously, so the last one seen per track is kept beside the session cache.
 */
export const streamingTransport: BitratePlayerStreaming = {
  resolveManifest: async (trackId) => {
    const session = await getPlaySession(trackId)
    tokens.set(trackId, session.token)
    return session.manifest
  },
  fetchRange,
  requestLicense,
  renditionUrl: ({ trackId, bitrate }) =>
    renditionUrl(trackId, bitrate, tokens.get(trackId) ?? NO_SESSION),
  positions: positionStore,
  crossOrigin: 'use-credentials',
}
