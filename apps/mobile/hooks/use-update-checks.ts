import { useEffect } from 'react'
import { AppState } from 'react-native'

import { useUpdateStore } from '@/lib/updates/update-store'

const CHECK_EVERY_MS = 6 * 60 * 60 * 1000

/** Looks for a new version at launch, and on returning to the app once six hours have passed. */
export function useUpdateChecks(): void {
  useEffect(() => {
    let checkedAt = 0
    const check = () => {
      if (Date.now() - checkedAt < CHECK_EVERY_MS) return
      checkedAt = Date.now()
      void useUpdateStore.getState().check('background')
    }
    check()
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check()
    })
    return () => subscription.remove()
  }, [])
}
