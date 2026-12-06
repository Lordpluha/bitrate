import type { Locale } from '@/shared/i18n'

export const STREAMING_QUALITIES = [
  'Automatic',
  'Low',
  'Normal',
  'High',
] as const
export type StreamingQuality = (typeof STREAMING_QUALITIES)[number]

export type InterfaceLanguage = Locale

export type SettingsSnapshot = {
  /** Audio */
  language: InterfaceLanguage
  streamingQuality: StreamingQuality
  /** Library and display */
  compactLibrary: boolean
  nowPlayingPanel: boolean
  /** Playback: similar tracks continue when the music ends. */
  autoplay: boolean
  /** Keyboard: device-only, never synced to the account. */
  singleKeyShortcuts: boolean
}

export type SettingsKey = keyof SettingsSnapshot
