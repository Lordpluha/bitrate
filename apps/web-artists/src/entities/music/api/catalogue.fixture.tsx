import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import type { CatalogueSearch } from '../model/catalogue'
import { useMusicCatalogue, useMusicCounts } from './catalogue'

export type CatalogueProps = {
  artistId: string | undefined
  tab: 'tracks' | 'releases'
  search: CatalogueSearch
}

export const trackPage = (page: number) => ({
  data: [
    {
      id: '019a0000-0000-7000-8000-000000000501',
      title: `Track ${page}`,
      artistName: 'Artist',
      version: 'ORIGINAL',
      status: 'READY',
      duration: 180,
      cover: null,
      previewUrl: null,
      isDemo: false,
      updatedAt: '2026-10-05T14:50:31.000Z',
      release: null,
      acceptsChanges: true,
      hasPendingChanges: false,
    },
  ],
  total: 7,
  page,
  limit: 6,
})

export const releasePage = (page: number) => ({
  data: [
    {
      id: '019a0000-0000-7000-8000-000000000601',
      title: `Release ${page}`,
      artistName: 'Artist',
      type: 'EP',
      status: 'RELEASED',
      cover: null,
      isDemo: false,
      trackCount: 3,
      acceptsChanges: false,
      hasPendingChanges: false,
      upc: null,
      scheduledAt: null,
      createdAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-05T14:50:31.000Z',
    },
  ],
  total: 7,
  page,
  limit: 6,
})

function wrapperFor() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
}

export function renderCatalogue(initial: CatalogueProps) {
  return renderHook(
    ({ artistId, tab, search }: CatalogueProps) =>
      useMusicCatalogue(artistId, tab, search),
    { wrapper: wrapperFor(), initialProps: initial },
  )
}

export function renderCounts(artistId: string | undefined) {
  return renderHook(
    ({ id }: { id: string | undefined }) => useMusicCounts(id),
    {
      wrapper: wrapperFor(),
      initialProps: { id: artistId },
    },
  )
}
