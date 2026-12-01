import { useSessionUser } from '@/entities/session/model/useSessionUser'
import { useT } from '@/shared/i18n/useT'
import { greetingKey } from '../model/greetingKey'

/** The design's `Made for Maya` eyebrow and the time-of-day greeting under it. */
export const HomeGreeting = () => {
  const t = useT()
  const name = useSessionUser()?.username ?? ''

  return (
    <header className="flex flex-col gap-1">
      <p className="font-semibold text-muted-foreground text-xs uppercase tracking-[0.12em]">
        {t('content.home.eyebrow', { name })}
      </p>
      <h1 className="font-display font-semibold text-[34px] text-foreground leading-tight">
        {t(greetingKey(new Date().getHours()), { name })}
      </h1>
    </header>
  )
}
