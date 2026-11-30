import type { ReactNode } from 'react'
import bitrateMark from '@/assets/brand/bitrate-mark.png'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { AppLink } from '@/shared/ui/AppLink'

export type AuthCardLayoutProps = {
  title: string
  subtitle: string
  children: ReactNode
}

/**
 * Account recovery (`Surface/Panel`, 440 px): the lockup, the heading, the step's content and
 * a way back to login, in one centred card.
 */
export const AuthCardLayout = ({ title, subtitle, children }: AuthCardLayoutProps) => {
  const t = useT()

  return (
    <main className="flex h-full items-center justify-center overflow-y-auto bg-background p-8 text-foreground">
      <div className="flex w-[440px] flex-col gap-5 rounded-[14px] border border-border bg-card p-6">
        <div className="flex items-center gap-2.5">
          <img alt="" className="size-7 object-contain" src={bitrateMark} />
          <span className="font-display font-semibold text-foreground text-xl">
            {t('common.appName')}
          </span>
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="font-display font-semibold text-2xl text-foreground">{title}</h1>
          <p className="text-muted-foreground text-sm">{subtitle}</p>
        </div>
        {children}
        <AppLink
          className="flex h-9 items-center justify-center rounded-md border border-border bg-background font-medium text-foreground text-sm hover:bg-surface-hover"
          href={ROUTES.login}
        >
          {t('auth.backToLogin')}
        </AppLink>
      </div>
    </main>
  )
}
