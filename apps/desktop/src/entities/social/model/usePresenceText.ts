import type { Friend } from '@/shared/api/schemas/social'
import { formatRelativeTime } from '@/shared/i18n/formatRelativeTime'
import { useLanguageStore } from '@/shared/i18n/useLanguageStore'
import { useT } from '@/shared/i18n/useT'
import { presenceLine } from './presenceLine'

/** A friend's status line in the interface language, and whether it is a now-playing line. */
export const usePresenceText = (friend: Friend) => {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const line = presenceLine(friend)

  if ('params' in line) return { text: t(line.key, line.params), listening: true }
  if ('since' in line) {
    const time = formatRelativeTime(line.since, new Date(), language)
    return { text: t(line.key, { time }), listening: false }
  }
  return { text: t(line.key), listening: false }
}
