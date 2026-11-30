import { cn } from '@bitrate/ui-react'

export type SkeletonLineProps = {
  className?: string
}

/** The design's `Skeleton/Line`: a block standing in for content that is loading. */
export const SkeletonLine = ({ className }: SkeletonLineProps) => (
  <div aria-hidden="true" className={cn('animate-pulse rounded-md bg-surface', className)} />
)
