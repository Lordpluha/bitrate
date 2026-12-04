import type { ErrorComponentProps } from '@tanstack/react-router'
import { ErrorState } from '@/shared/ui/ErrorState'

/** A screen that threw while rendering: the error state, with a retry that re-renders it. */
export const RouteError = ({ reset }: ErrorComponentProps) => (
  <div className="flex h-full items-center justify-center p-6">
    <ErrorState onRetry={reset} />
  </div>
)
