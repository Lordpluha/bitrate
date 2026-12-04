import { isTauri } from '@tauri-apps/api/core'
import { useEffect } from 'react'
import { useUpdateStore } from './useUpdateStore'

/** The app can stay in the tray for days, so a check at launch is not enough. */
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000

/** Looks for a new version at launch and every six hours; does nothing in a plain browser. */
export const useBackgroundUpdateChecks = () => {
  useEffect(() => {
    if (!isTauri()) return
    const check = () => void useUpdateStore.getState().check('background')
    check()
    const timer = setInterval(check, CHECK_EVERY_MS)
    return () => clearInterval(timer)
  }, [])
}
