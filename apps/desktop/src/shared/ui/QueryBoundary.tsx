import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ApiError } from '@/shared/api/ApiError'
import { ErrorState } from './ErrorState'
import { LoadingState } from './LoadingState'

export type QueryBoundaryProps<TData> = {
  query: UseQueryResult<TData>
  /** Drawn while the first answer is pending; a spinner when omitted. */
  loading?: ReactNode
  /** Drawn when the API says the thing does not exist. */
  notFound?: ReactNode
  /** Drawn when the data is there but has nothing to show (an empty list). */
  empty?: ReactNode
  isEmpty?: (data: TData) => boolean
  /** Replaces the generic error block, for screens whose design words the failure itself. */
  error?: (retry: () => void) => ReactNode
  children: (data: TData) => ReactNode
}

/**
 * The four states every data-backed block has — loading, error (with retry), not found and
 * empty — around the one that shows the data. Screens stay a single expression of their data.
 */
export const QueryBoundary = <TData,>({
  query,
  loading,
  notFound,
  empty,
  isEmpty,
  error,
  children,
}: QueryBoundaryProps<TData>) => {
  if (query.isPending) return loading ?? <LoadingState />
  if (query.isError) {
    if (notFound && query.error instanceof ApiError && query.error.isNotFound) return notFound
    const retry = () => void query.refetch()
    return error ? error(retry) : <ErrorState onRetry={retry} />
  }
  if (empty && isEmpty?.(query.data)) return empty
  return children(query.data)
}
