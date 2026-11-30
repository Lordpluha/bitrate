import { Toaster } from '@bitrate/ui-react'
import { QueryClientProvider } from '@tanstack/react-query'
import type { PropsWithChildren } from 'react'
import { queryClient } from '@/shared/api/queryClient'
import { useThemeStore } from '@/shared/theme/useThemeStore'
import { useSessionExpiryRedirect } from '../session/useSessionExpiryRedirect'

/** Server state, toasts and the session watch around the whole window. */
export const AppProviders = ({ children }: PropsWithChildren) => {
  const theme = useThemeStore((state) => state.theme)
  useSessionExpiryRedirect()

  return (
    <QueryClientProvider client={queryClient}>
      <Toaster theme={theme === 'light' ? 'light' : 'dark'} />
      {children}
    </QueryClientProvider>
  )
}
