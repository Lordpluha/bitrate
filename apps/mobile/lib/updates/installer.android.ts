import Constants from 'expo-constants'
import { File, Paths } from 'expo-file-system'
import { startActivityAsync } from 'expo-intent-launcher'

import { findUpdate, type UpdateOffer } from './find-update'

/** Set only for the APK attached to a GitHub Release: a store build updates through the store. */
const MANIFEST_URL = process.env.EXPO_PUBLIC_UPDATE_MANIFEST_URL
/** `Intent.FLAG_GRANT_READ_URI_PERMISSION`: lets the system installer read the package. */
const GRANT_READ = 1

/** A development build has no release to replace. */
export const canUpdate = !__DEV__ && Boolean(MANIFEST_URL)

/** The newer version on offer, or `null` when this one is the latest. */
export async function checkForUpdate(): Promise<UpdateOffer | null> {
  const installed = Constants.expoConfig?.version
  if (!canUpdate || !MANIFEST_URL || !installed) return null
  const response = await fetch(MANIFEST_URL, { cache: 'no-store' })
  if (!response.ok) throw new Error(`Release check failed: ${response.status}`)
  return findUpdate({ manifest: await response.json(), installed })
}

/** Downloads the package and returns where the installer can read it. */
export async function downloadUpdate(url: string, onProgress: (percent: number) => void): Promise<string> {
  const file = await File.downloadFileAsync(url, new File(Paths.cache, 'bitrate-update.apk'), {
    idempotent: true,
    onProgress: ({ bytesWritten, totalBytes }) => {
      if (totalBytes > 0) onProgress(Math.floor((bytesWritten / totalBytes) * 100))
    },
  })
  return file.contentUri
}

/**
 * Opens the system installer, which checks that the package is signed with the same key. Resolves
 * only if the listener comes back without installing: an installed update ends this process.
 */
export async function installUpdate(packageUri: string): Promise<void> {
  await startActivityAsync('android.intent.action.VIEW', {
    data: packageUri,
    type: 'application/vnd.android.package-archive',
    flags: GRANT_READ,
  })
}
