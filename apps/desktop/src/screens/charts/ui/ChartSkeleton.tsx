import { useT } from '@/shared/i18n/useT'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'

const ROWS = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8'] as const

/** The design's `Trending & charts / Loading`: ranked rows. */
export const ChartSkeleton = () => {
  const t = useT()

  return (
    <div aria-busy="true" className="flex flex-col gap-3" role="status">
      <span className="sr-only">{t('common.loading')}</span>
      {ROWS.map((row) => (
        <SkeletonLine className="h-12" key={row} />
      ))}
    </div>
  )
}
