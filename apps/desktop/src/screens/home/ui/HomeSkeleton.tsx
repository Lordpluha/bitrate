import { useT } from '@/shared/i18n/useT'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'

const SHELVES = ['s1', 's2', 's3'] as const
const CARDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'] as const

/** The design's `Home / Loading`: a heading bar over shelves of card placeholders. */
export const HomeSkeleton = () => {
  const t = useT()

  return (
    <div aria-busy="true" className="flex flex-col gap-6 p-8" role="status">
      <span className="sr-only">{t('common.loading')}</span>
      <SkeletonLine className="h-7 w-[220px]" />
      {SHELVES.map((shelf) => (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-5" key={shelf}>
          {CARDS.map((card) => (
            <div className="flex flex-col gap-2.5" key={card}>
              <SkeletonLine className="aspect-square w-full rounded-lg" />
              <SkeletonLine className="h-3 w-4/5" />
              <SkeletonLine className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
