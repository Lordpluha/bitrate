import { useT } from '@/shared/i18n/useT'
import { SkeletonLine } from '../SkeletonLine'

const ROWS = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'] as const

/** The design's loading state for album and playlist pages: header, action bar and rows. */
export const CollectionSkeleton = () => {
  const t = useT()

  return (
    <div aria-busy="true" className="flex flex-col gap-6 p-8" role="status">
      <span className="sr-only">{t('common.loading')}</span>
      <div className="flex h-[260px] items-end gap-6 rounded-2xl bg-card p-7">
        <SkeletonLine className="size-[200px] rounded-xl" />
        <div className="flex flex-1 flex-col gap-3 pb-1">
          <SkeletonLine className="h-3 w-16" />
          <SkeletonLine className="h-14 w-2/3" />
          <SkeletonLine className="h-3 w-48" />
        </div>
      </div>
      <SkeletonLine className="size-14 rounded-full" />
      <div className="flex flex-col gap-2">
        {ROWS.map((row) => (
          <SkeletonLine className="h-[56px]" key={row} />
        ))}
      </div>
    </div>
  )
}
