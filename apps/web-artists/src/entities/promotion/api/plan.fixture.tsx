import { clientFetchClient } from '@shared/api/fetchClient'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { vi } from 'vitest'
import type { PromotionPlan, PromotionStep } from '../model/promotion.schema'

export const promotionArtistId = 'artist-1'
export const promotionReleaseId = '019a0000-0000-7000-8000-000000000500'
export const stepId = '019a0000-0000-7000-8000-000000000501'

export const promotionStep = (
  overrides: Partial<PromotionStep> = {},
): PromotionStep => ({
  id: stepId,
  position: 0,
  offsetDays: -7,
  dueAt: null,
  phase: 'PRE',
  kind: 'POST',
  channels: ['INSTAGRAM'],
  title: 'Teaser',
  body: 'Coming soon',
  state: 'SUGGESTED',
  aiGenerated: true,
  regenerating: false,
  regenerationFailure: null,
  ...overrides,
})

export const promotionPlan = (
  overrides: Partial<PromotionPlan> = {},
): PromotionPlan => ({
  id: '019a0000-0000-7000-8000-000000000502',
  version: 1,
  status: 'READY',
  failure: null,
  createdAt: '2026-10-05T14:50:31.000Z',
  releaseDate: null,
  steps: [promotionStep()],
  ...overrides,
})

type Method = 'GET' | 'POST'

/** Resolves one client method with the given status, body and error body. */
export function respondPromotion(
  method: Method,
  status: number,
  data: unknown,
  error?: unknown,
) {
  return vi.spyOn(clientFetchClient, method).mockResolvedValue({
    data,
    error,
    response: new Response(null, { status }),
  } as never)
}

export function renderPromotionHook<Result>(hook: () => Result) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(hook, { wrapper })
  return { result, queryClient }
}
