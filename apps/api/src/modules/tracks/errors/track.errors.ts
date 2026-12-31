/** Message keys the `HttpExceptionFilter` translates — never literal English. */
export const TRACK_ERRORS = {
  /** Re-encryption needs `PLAYBACK_KEY_ENCRYPTION_KEY`; without it jobs would publish clear files. */
  ENCRYPTION_KEY_MISSING: 'errors.track.encryption_key_missing',
} as const
