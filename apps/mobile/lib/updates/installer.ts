import type { UpdateOffer } from './find-update'

/** Only the Android APK updates itself; iOS installs through the store and the web build reloads. */
export const canUpdate = false

export const checkForUpdate = async (): Promise<UpdateOffer | null> => null

export const downloadUpdate = async (_url: string, _onProgress: (percent: number) => void): Promise<string> => {
  throw new Error('In-app updates are Android-only')
}

export const installUpdate = async (_package: string): Promise<void> => {
  throw new Error('In-app updates are Android-only')
}
