import type { ReactNode } from 'react'
import { AuthBrandPanel } from './AuthBrandPanel'

export type AuthLayoutProps = {
  /** The line on the brand panel. */
  headline: string
  title: string
  subtitle?: string
  children: ReactNode
}

/** Sign-in and sign-up: the brand panel left, a 400 px column of heading and form right. */
export const AuthLayout = ({ headline, title, subtitle, children }: AuthLayoutProps) => (
  <div className="flex h-full bg-background text-foreground">
    <AuthBrandPanel headline={headline} />
    <main className="flex flex-1 items-center justify-center overflow-y-auto px-8 py-12">
      <div className="flex w-[400px] flex-col gap-[22px]">
        <div className="flex flex-col gap-2">
          <h1 className="font-display font-semibold text-2xl text-foreground">{title}</h1>
          {subtitle && <p className="text-muted-foreground text-sm">{subtitle}</p>}
        </div>
        {children}
      </div>
    </main>
  </div>
)
