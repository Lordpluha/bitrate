import type { FieldError } from 'react-hook-form'
import { isMessageKey } from '@/shared/i18n/isMessageKey'
import { useT } from '@/shared/i18n/useT'

/**
 * Translates a field's validation message. Schemas carry translation keys as messages, so the
 * rules stay in one place and the text follows the interface language; any other message (a
 * zod default) is shown as it is.
 */
export const useFieldError = () => {
  const t = useT()
  return (error: FieldError | undefined) => {
    const message = error?.message
    if (!message) return undefined
    return isMessageKey(message) ? t(message) : message
  }
}
