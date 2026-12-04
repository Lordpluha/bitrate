import { useT } from '@/shared/i18n/useT'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'

const ROWS = ['r1', 'r2', 'r3', 'r4', 'r5'] as const
const CARDS = ['c1', 'c2', 'c3'] as const

/** The design's `Artist / Loading`: hero, actions, Popular rows and discography cards. */
export const ArtistSkeleton = () => {
  const t = useT()

  return (
    <div aria-busy="true" className="flex flex-col gap-8 p-8" role="status">
      <span className="sr-only">{t('common.loading')}</span>
      <SkeletonLine className="h-[320px] rounded-2xl" />
      <div className="flex items-center gap-[18px]">
        <SkeletonLine className="size-14 rounded-full" />
        <SkeletonLine className="h-8 w-24 rounded-full" />
      </div>
      <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-8">
        <div className="flex flex-col gap-3">
          {ROWS.map((row) => (
            <SkeletonLine className="h-12" key={row} />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-4">
          {CARDS.map((card) => (
            <SkeletonLine className="aspect-[3/4] rounded-xl" key={card} />
          ))}
        </div>
      </div>
    </div>
  )
}
