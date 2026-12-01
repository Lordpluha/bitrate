import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { trackSchema } from '@/shared/api/schemas/catalog'
import { pageOf } from '@/shared/api/schemas/common'

/** How many recently played tracks one page of Recents shows. */
export const HISTORY_PAGE_SIZE = 20

const historyEntrySchema = z.object({
  id: z.string(),
  listenedAt: z.string(),
  track: trackSchema,
})

export type HistoryEntry = z.infer<typeof historyEntrySchema>

/** One page of recently played tracks, one entry per track at its latest listen. */
export const fetchHistoryPage = async (page: number) => {
  const result = await apiClient.GET('/api/v1/history', {
    params: { query: { page, limit: HISTORY_PAGE_SIZE } },
  })
  return parseResult(result, pageOf(historyEntrySchema))
}

/** Recently played tracks, artists embedded — the first page, for the library tab. */
export const historyQuery = (page = 1) =>
  queryOptions({
    queryKey: ['history', page] as const,
    queryFn: () => fetchHistoryPage(page),
  })
