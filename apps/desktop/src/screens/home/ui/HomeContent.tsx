import { useNavigate } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import type { FeedSection } from '@/entities/discovery/api/feedQuery'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { StateMessage } from '@/shared/ui/StateMessage'
import { FeedShelf } from './FeedShelf'
import { HomeGreeting } from './HomeGreeting'
import { PopularArtists } from './PopularArtists'
import { QuickTiles } from './QuickTiles'

export type HomeContentProps = {
  sections: readonly FeedSection[]
}

/** Greeting, quick tiles, the feed's shelves and popular artists — or a nudge to search. */
export const HomeContent = ({ sections }: HomeContentProps) => {
  const t = useT()
  const navigate = useNavigate()

  return (
    <div className="flex flex-col gap-8 p-8">
      <div className="flex flex-col gap-6">
        <HomeGreeting />
        <QuickTiles />
      </div>
      {sections.length === 0 ? (
        <StateMessage
          action={{
            label: t('content.home.search'),
            onClick: () => void navigate({ href: ROUTES.search }),
          }}
          description={t('content.home.emptyDescription')}
          icon={Search}
          title={t('content.home.emptyTitle')}
        />
      ) : (
        sections.map((section) => <FeedShelf key={section.id} section={section} />)
      )}
      <PopularArtists />
    </div>
  )
}
