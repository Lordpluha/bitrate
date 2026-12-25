import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { releaseSummarySchema } from '../model/release.schema'

export const artistId = '019a0000-0000-7000-8000-000000000100'
export const otherArtistId = '019a0000-0000-7000-8000-000000000199'
export const releaseId = '019a0000-0000-7000-8000-000000000200'
export const otherReleaseId = '019a0000-0000-7000-8000-000000000299'

export const release = releaseSummarySchema.parse({
  id: releaseId,
  title: 'Steel Ball Run',
  type: 'SINGLE',
  status: 'DRAFT',
  upc: null,
  scheduledAt: null,
  createdAt: '2026-10-05T14:50:30.366Z',
  updatedAt: '2026-10-05T14:50:31.000Z',
})

export const listKey = ['releases', artistId] as const
export const detailKey = (id: string) =>
  ['releases', artistId, 'detail', id] as const
export const otherArtistKey = ['releases', otherArtistId] as const

/** A cache, by default seeded with the artist's list and two release details. */
export function setupClient(seeded = true) {
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity } },
  })
  if (seeded) seed(client)
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const invalidated = (key: readonly unknown[]) =>
    client.getQueryState(key)?.isInvalidated
  return { client, wrapper, invalidated }
}

function seed(client: QueryClient) {
  client.setQueryData(listKey, ['list'])
  client.setQueryData(detailKey(releaseId), { ...release, title: 'Old' })
  client.setQueryData(detailKey(otherReleaseId), {
    ...release,
    id: otherReleaseId,
  })
  client.setQueryData(otherArtistKey, ['other'])
  client.setQueryData(['releases', otherArtistId, 'detail', releaseId], release)
}
