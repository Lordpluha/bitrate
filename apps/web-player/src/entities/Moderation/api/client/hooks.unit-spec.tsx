import type { useMutation as useTanstackMutation } from '@tanstack/react-query'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type ReportInit = {
  body: { entityId: string; entityType: 'track'; reason: string }
}
type ReportOptions = Omit<
  Parameters<typeof useTanstackMutation<unknown, Error, ReportInit>>[0],
  'mutationFn'
>

const api = vi.hoisted(() => ({ POST: vi.fn() }))

/** Stands in for openapi-react-query: calls the fetch client and throws its error. */
vi.mock('@/shared/api/client', async () => {
  const { useMutation } = await import('@tanstack/react-query')
  return {
    clientFetchClient: api,
    useMutation: (_method: 'post', path: string, options: ReportOptions) =>
      useMutation({
        ...options,
        mutationFn: async (init: ReportInit) => {
          const { data, error } = await api.POST(path, init)
          if (error) throw error
          return data
        },
      }),
  }
})

import { useCreateModerationReport } from './hooks'

const report = {
  body: { entityId: 't1', entityType: 'track', reason: 'SPAM' },
} satisfies ReportInit

const renderReportHook = () => {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, ...renderHook(useCreateModerationReport, { wrapper }) }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useCreateModerationReport', () => {
  it('posts the report to the moderation endpoint', async () => {
    api.POST.mockResolvedValue({ data: { id: 'r1' }, error: undefined })
    const { result } = renderReportHook()
    const outcome = await act(() => result.current.mutateAsync(report))

    expect(api.POST).toHaveBeenCalledWith('/api/v1/moderation/reports', report)
    expect(outcome).toEqual({ id: 'r1' })
  })

  it('names the toast shown when the report fails', async () => {
    api.POST.mockResolvedValue({ data: undefined, error: new Error('boom') })
    const { client, result } = renderReportHook()

    const error = await act(() =>
      result.current.mutateAsync(report).catch((reason: unknown) => reason),
    )

    expect(error).toBeInstanceOf(Error)
    const [mutation] = client.getMutationCache().getAll()
    expect(mutation?.options.meta).toEqual({
      errorMessage: 'Could not submit report',
    })
  })
})
