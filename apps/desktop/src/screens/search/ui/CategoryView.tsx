import { useQuery } from '@tanstack/react-query'
import { ListMusic } from 'lucide-react'
import { browseCategoriesQuery } from '@/entities/discovery/api/browseCategoriesQuery'
import { categoryPlaylistsQuery } from '@/entities/discovery/api/categoryPlaylistsQuery'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { FailureState } from '@/shared/ui/FailureState'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { StateMessage } from '@/shared/ui/StateMessage'
import { CardGrid } from '@/shared/ui/content/CardGrid'
import { MediaCard } from '@/shared/ui/content/MediaCard'
import { SectionHeader } from '@/shared/ui/content/SectionHeader'
import { CategoryHeader } from './CategoryHeader'
import { SearchSkeleton } from './SearchSkeleton'

export type CategoryViewProps = {
  slug: string
}

/** `Search / Category`: the genre's banner over its most-followed public playlists. */
export const CategoryView = ({ slug }: CategoryViewProps) => {
  const t = useT()
  const category = useQuery({
    ...browseCategoriesQuery,
    select: (list) => list.find((item) => item.slug === slug) ?? null,
  })
  const playlists = useQuery(categoryPlaylistsQuery(slug))
  const name = category.data?.name ?? slug

  return (
    <div className="flex flex-col gap-8 p-8">
      <CategoryHeader category={category.data ?? null} name={name} />
      <QueryBoundary
        empty={
          <StateMessage
            description={t('search.categoryEmptyDescription')}
            icon={ListMusic}
            title={t('search.categoryEmptyTitle')}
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
        loading={<SearchSkeleton />}
        query={playlists}
      >
        {(list) => (
          <section className="flex flex-col gap-4">
            <SectionHeader title={t('search.popularIn', { name })} />
            <CardGrid>
              {list.map((playlist) => (
                <MediaCard
                  coverUrl={mediaUrl(playlist.cover, 'playlists/covers')}
                  href={ROUTES.playlist(playlist.id)}
                  key={playlist.id}
                  subtitle={[t('content.kinds.playlist'), playlist.user?.username]
                    .filter(Boolean)
                    .join(' · ')}
                  title={playlist.title}
                />
              ))}
            </CardGrid>
          </section>
        )}
      </QueryBoundary>
    </div>
  )
}
