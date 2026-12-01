import { useCallback } from 'react'
import type { Language } from './languages'
import { en } from './messages/en/index'
import { pl } from './messages/pl/index'
import { uk } from './messages/uk/index'
import { translate } from './translate'
import type { MessageKey, MessageParams, MessageTree } from './types'
import { useLanguageStore } from './useLanguageStore'

const DICTIONARIES: Record<Language, MessageTree> = { en, uk, pl }

/** Translator for the current language: `t('common.retry')`, `t('home.greeting', { name })`. */
export const useT = () => {
  const language = useLanguageStore((state) => state.language)

  return useCallback(
    (key: MessageKey, params?: MessageParams) => translate(DICTIONARIES[language], en, key, params),
    [language],
  )
}
