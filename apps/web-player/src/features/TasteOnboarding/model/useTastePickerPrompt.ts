'use client'

import { useTastePicker } from '@entities/Taste'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { shouldOfferTastePicker } from '@/features/TasteOnboarding/lib/shouldOfferTastePicker'
import { useAuth } from '@/shared/hooks'
import { ROUTES } from '@/shared/routes'

/** Session flag: the picker was offered, so a failed skip cannot bounce the listener back. */
export const TASTE_PICKER_OFFERED_KEY = 'bitrate:taste-picker-offered'

const wasOffered = () =>
  typeof window !== 'undefined' &&
  window.sessionStorage.getItem(TASTE_PICKER_OFFERED_KEY) === '1'

/** Sends a signed-in listener to the taste picker once, until they save or skip it. */
export const useTastePickerPrompt = () => {
  const { isAuthenticated } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const picker = useTastePicker({ enabled: isAuthenticated })
  const status = isAuthenticated ? picker.data?.status : undefined

  useEffect(() => {
    if (!shouldOfferTastePicker({ offered: wasOffered(), pathname, status })) {
      return
    }
    window.sessionStorage.setItem(TASTE_PICKER_OFFERED_KEY, '1')
    router.push(ROUTES.tastePicker)
  }, [pathname, router, status])
}
