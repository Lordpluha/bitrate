type RequireUrlInput = { name: string; value: string | undefined }

/** Both addresses are inlined at build time, so a missing one can only be fixed by rebuilding. */
function requireUrl({ name, value }: RequireUrlInput): string {
  if (!value) throw new Error(`${name} is not set. See apps/mobile/.env.example.`)
  return value.replace(/\/$/, '')
}

/** The Bitrate API origin. */
export const API_BASE_URL = requireUrl({
  name: 'EXPO_PUBLIC_API_URL',
  value: process.env.EXPO_PUBLIC_API_URL,
})

/** The web player origin, used for pages the app opens in the browser (legal documents). */
export const WEB_PLAYER_URL = requireUrl({
  name: 'EXPO_PUBLIC_WEB_PLAYER_URL',
  value: process.env.EXPO_PUBLIC_WEB_PLAYER_URL,
})
