import { toast } from '@bitrate/ui-react'
import { MutationCache, QueryClient } from '@tanstack/react-query'
import { shouldRetry } from './shouldRetry'

/** What a mutation may declare about its own feedback. */
export type MutationFeedback = {
  /** Shown as a success toast when the mutation resolves. */
  successMessage?: string
  /** Replaces the API's message in the error toast. */
  errorMessage?: string
}

const readFeedback = (meta: unknown): MutationFeedback =>
  typeof meta === 'object' && meta !== null ? (meta as MutationFeedback) : {}

/**
 * The renderer's query client. Queries surface their errors in the screen that asked (each
 * screen draws its own error state); mutations — user actions — answer with a toast.
 */
export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetry,
        refetchOnWindowFocus: false,
        staleTime: 30_000,
      },
      mutations: { retry: false },
    },
    mutationCache: new MutationCache({
      onSuccess: (_data, _variables, _context, mutation) => {
        const { successMessage } = readFeedback(mutation.meta)
        if (successMessage) toast.success(successMessage)
      },
      onError: (error, _variables, _context, mutation) => {
        const { errorMessage } = readFeedback(mutation.meta)
        toast.error(errorMessage ?? error.message)
      },
    }),
  })
