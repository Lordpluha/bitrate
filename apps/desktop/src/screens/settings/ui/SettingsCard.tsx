import type { ReactNode } from 'react'
import { useT } from '@/shared/i18n/useT'

export type SettingsCardProps = {
  title: string
  /** Marks settings kept on this computer rather than in the account. */
  deviceOnly?: boolean
  children: ReactNode
}

/** A settings group: a titled card of rows, as in the design. */
export const SettingsCard = ({ title, deviceOnly = false, children }: SettingsCardProps) => {
  const t = useT()

  return (
    <section className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-3 pb-2">
        <h2 className="font-display font-semibold text-foreground text-lg">{title}</h2>
        {deviceOnly && (
          <span className="rounded-full bg-muted px-2 py-0.5 font-semibold text-[11px] text-foreground">
            {t('settings.thisDevice')}
          </span>
        )}
      </div>
      {children}
    </section>
  )
}
