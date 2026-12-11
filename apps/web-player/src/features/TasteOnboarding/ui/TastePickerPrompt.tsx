'use client'

import { useTastePickerPrompt } from '@/features/TasteOnboarding/model/useTastePickerPrompt'

/** Mounted once in the app shell; renders nothing. */
export const TastePickerPrompt = () => {
  useTastePickerPrompt()
  return null
}
