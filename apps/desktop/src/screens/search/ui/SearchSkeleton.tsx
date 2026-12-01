import { useT } from '@/shared/i18n/useT'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'

const CARDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'] as const
const ROWS = ['r1', 'r2', 'r3', 'r4'] as const

/** The design's `Search / Loading`: a top result and songs above a shelf of cards. */
export const SearchSkeleton = () => {
  const t = useT()

  return (
    <div aria-busy="true" className="flex flex-col gap-8" role="status">
      <span className="sr-only">{t('common.loading')}</span>
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-6">
        <SkeletonLine className="h-[220px] rounded-2xl" />
        <div className="flex flex-col gap-3">
          {ROWS.map((row) => (
            <SkeletonLine className="h-12" key={row} />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-5">
        {CARDS.map((card) => (
          <div className="flex flex-col gap-2.5" key={card}>
            <SkeletonLine className="aspect-square w-full rounded-lg" />
            <SkeletonLine className="h-3 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  )
}
