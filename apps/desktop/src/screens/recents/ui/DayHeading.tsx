import { useLanguageStore } from '@/shared/i18n/useLanguageStore'
import { useT } from '@/shared/i18n/useT'
import type { DayKey } from '../model/groupByDay'

export type DayHeadingProps = {
  day: DayKey
}

/** A Recents group heading: Today, Yesterday or the date ("6 October"). */
export const DayHeading = ({ day }: DayHeadingProps) => {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const label =
    day === 'today'
      ? t('library.recents.today')
      : day === 'yesterday'
        ? t('library.recents.yesterday')
        : new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long' }).format(day)

  return <h2 className="font-display font-semibold text-[20px] text-foreground">{label}</h2>
}
