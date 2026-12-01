import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { Cover } from '@/shared/ui/Cover'
import { LikedCover } from '@/shared/ui/content/LikedCover'
import { useLibraryItems } from '@/widgets/library-panel/useLibraryItems'
import { QuickTile } from './QuickTile'

/** Liked Songs plus this many library collections fill the design's 4 × 2 grid. */
const LIBRARY_TILES = 7

/** The quick-access grid: Liked Songs first, then the listener's library. */
export const QuickTiles = () => {
  const t = useT()
  const { items } = useLibraryItems()

  return (
    <nav
      aria-label={t('shell.library')}
      className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2"
    >
      <QuickTile
        artwork={<LikedCover className="size-14" />}
        href={ROUTES.likedSongs}
        title={t('content.home.likedSongs')}
      />
      {items.slice(0, LIBRARY_TILES).map((item) => (
        <QuickTile
          artwork={<Cover className="size-14 rounded-none" src={item.coverUrl} />}
          href={item.href}
          key={`${item.kind}:${item.id}`}
          title={item.title}
        />
      ))}
    </nav>
  )
}
