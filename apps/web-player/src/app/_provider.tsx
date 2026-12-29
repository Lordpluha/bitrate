'use client'

import { Toaster } from '@bitrate/ui-react'
import { useSettingsPersistence, useSettingsStore } from '@entities/Settings'
import { SupportChatWidget } from '@features/SupportChat'
import { shouldRetryApiQuery } from '@shared/api/errors'
import { showApiErrorToast, showApiSuccessToast } from '@shared/api/feedback'
import { ThemeProvider } from '@shared/contexts'
import { I18nProvider } from '@shared/i18n'
import { getPathLocale } from '@shared/routes'
import { ServiceWorkerRegistration } from '@shared/ui/ServiceWorkerRegistration'
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { usePathname } from 'next/navigation'
import type { PropsWithChildren } from 'react'
import { useState } from 'react'

interface ApiFeedbackMeta {
  errorMessage?: string
  successMessage?: string
  suppressErrorToast?: boolean
  suppressSuccessToast?: boolean
}

const getFeedbackMeta = (meta: unknown): ApiFeedbackMeta => {
  if (typeof meta !== 'object' || meta === null) return {}

  return meta as ApiFeedbackMeta
}

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetryApiQuery,
        refetchOnWindowFocus: false,
      },
    },
    queryCache: new QueryCache({
      onError: (error, query) => {
        const meta = getFeedbackMeta(query.meta)
        if (!meta.suppressErrorToast) {
          showApiErrorToast(error, meta.errorMessage)
        }
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        const meta = getFeedbackMeta(mutation.meta)
        if (!meta.suppressErrorToast) {
          showApiErrorToast(error, meta.errorMessage)
        }
      },
      onSuccess: (_data, _variables, _context, mutation) => {
        const meta = getFeedbackMeta(mutation.meta)
        if (meta.successMessage && !meta.suppressSuccessToast) {
          showApiSuccessToast(meta.successMessage)
        }
      },
    }),
  })

export const Provider = ({ children }: PropsWithChildren) => {
  const [queryClient] = useState(createQueryClient)
  const language = useSettingsStore((state) => state.language)
  /** A localised URL keeps its language, whatever the visitor's settings say. */
  const locale = getPathLocale(usePathname()) ?? language
  useSettingsPersistence()

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider locale={locale}>
        <ThemeProvider>
          <Toaster />
          <ServiceWorkerRegistration />
          <SupportChatWidget />
          {children}
        </ThemeProvider>
      </I18nProvider>
      {/* Beside Next's own indicator: the support chat owns the bottom-right corner. */}
      <div className="fixed bottom-4 left-16 z-50">
        <ReactQueryDevtools buttonPosition="relative" initialIsOpen={false} />
      </div>
    </QueryClientProvider>
  )
}
