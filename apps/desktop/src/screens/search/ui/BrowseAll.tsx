import { useQuery } from '@tanstack/react-query'
import { Compass } from 'lucide-react'
import { browseCategoriesQuery } from '@/entities/discovery/api/browseCategoriesQuery'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { AppLink } from '@/shared/ui/AppLink'
import { FailureState } from '@/shared/ui/FailureState'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'
import { StateMessage } from '@/shared/ui/StateMessage'

const TILE_GRID = 'grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-5'
const SKELETON_TILES = ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8', 't9', 't10'] as const

/** The design's `Browse all`: one coloured tile per genre. */
export const BrowseAll = () => {
  const t = useT()
  const categories = useQuery(browseCategoriesQuery)

  return (
    <div className="flex h-full flex-col gap-7 p-8">
      <h1 className="font-display font-semibold text-[32px] text-foreground leading-tight">
        {t('search.browseAll')}
      </h1>
      <QueryBoundary
        empty={
          <StateMessage
            description={t('search.browseEmptyDescription')}
            icon={Compass}
            title={t('search.browseEmptyTitle')}
          />
        }
        error={(retry) => (
          <FailureState
            description={t('search.errorDescription')}
            onRetry={retry}
            title={t('search.errorTitle')}
          />
        )}
        isEmpty={(list) => list.length === 0}
        loading={
          <div aria-busy="true" className={TILE_GRID} role="status">
            <span className="sr-only">{t('common.loading')}</span>
            {SKELETON_TILES.map((tile) => (
              <SkeletonLine className="h-[120px] rounded-xl" key={tile} />
            ))}
          </div>
        }
        query={categories}
      >
        {(list) => (
          <nav aria-label={t('search.browseAll')} className={TILE_GRID}>
            {list.map((category) => (
              <AppLink
                className="flex h-[120px] items-start overflow-hidden rounded-xl bg-surface p-4 font-display font-semibold text-xl text-white leading-tight transition-transform hover:scale-[1.02]"
                href={ROUTES.searchCategory(category.slug)}
                key={category.id}
                style={category.color ? { backgroundColor: category.color } : undefined}
              >
                <span className="max-w-[85%] [overflow-wrap:anywhere]">{category.name}</span>
              </AppLink>
            ))}
          </nav>
        )}
      </QueryBoundary>
    </div>
  )
}
