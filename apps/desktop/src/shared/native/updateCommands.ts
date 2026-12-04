import { invoke } from '@tauri-apps/api/core'

/*
 * In-app update commands of the native shell (`src-tauri/src/updates`). They reject with a
 * technical message for the log; screens show their own translated text.
 */

/** The running version, e.g. `3.2.0`. */
export const getAppVersion = async (): Promise<string> => {
  const version = await invoke<unknown>('app_version')
  return typeof version === 'string' ? version : ''
}

/** The newer version on offer, or `null` when this one is the latest. */
export const checkForUpdate = async (): Promise<string | null> => {
  const version = await invoke<unknown>('check_for_update')
  return typeof version === 'string' ? version : null
}

/** Downloads and verifies the offered update; progress arrives as native events. */
export const downloadUpdate = async (): Promise<void> => {
  await invoke('download_update')
}

/** Installs the downloaded update and restarts the app. */
export const installUpdate = async (): Promise<void> => {
  await invoke('install_update')
}
