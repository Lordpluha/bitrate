import { toast } from '@bitrate/ui-react'
import { MutationCache, QueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { shouldRetry } from './shouldRetry'

/** What a mutation may declare about its own feedback in `meta`. */
const feedbackSchema = z.object({
  /** Shown as a success toast when the mutation resolves. */
  successMessage: z.string().optional(),
  /** Replaces the API's message in the error toast. */
  errorMessage: z.string().optional(),
  /** The screen shows the failure itself (a form alert), so no toast. */
  silent: z.boolean().optional(),
})

export type MutationFeedback = z.infer<typeof feedbackSchema>

const readFeedback = (meta: unknown): MutationFeedback => feedbackSchema.safeParse(meta).data ?? {}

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
        const { errorMessage, silent } = readFeedback(mutation.meta)
        if (!silent) toast.error(errorMessage ?? error.message)
      },
    }),
  })
