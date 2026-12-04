import type { Metadata } from 'next'
import type { PropsWithChildren } from 'react'

/** Account forms are not search results; their links still lead back into the site. */
export const metadata: Metadata = { robots: { follow: true, index: false } }

/** Sign-in, sign-up and account recovery: full-screen, without the public header and footer. */
export default function AuthLayout({ children }: PropsWithChildren) {
  return (
    <div className="min-h-dvh bg-background text-foreground">{children}</div>
  )
}
