import { Button } from '@bitrate/ui-react'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { CreatePlaylistForm } from '@/features/create-playlist/ui/CreatePlaylistForm'
import { useT } from '@/shared/i18n/useT'
import { HistoryTracks } from '@/widgets/history-tracks/HistoryTracks'
import { useLibraryItems } from '@/widgets/library-panel/useLibraryItems'
import { CollectionsTab } from './ui/CollectionsTab'
import { LikedTracksTab } from './ui/LikedTracksTab'
import { type LibraryTab, LibraryTabs } from './ui/LibraryTabs'

/** `Library`: the listener's playlists, liked tracks, albums and history, and a new playlist. */
export const LibraryScreen = () => {
  const t = useT()
  const [tab, setTab] = useState<LibraryTab>('playlists')
  const [creating, setCreating] = useState(false)
  const ownPlaylists = useLibraryItems().items.filter((item) => item.owner === null)
  const startCreating = () => {
    setTab('playlists')
    setCreating(true)
  }

  return (
    <div className="flex flex-col gap-6 p-8">
      <header className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="font-semibold text-muted-foreground text-xs uppercase tracking-[0.12em]">
            {t('library.eyebrow')}
          </p>
          <h1 className="font-display font-semibold text-[34px] text-foreground leading-tight">
            {t('library.title')}
          </h1>
        </div>
        <Button onClick={startCreating} size="sm" variant="primary">
          <Plus aria-hidden="true" className="size-4" />
          {t('library.create')}
        </Button>
      </header>
      <LibraryTabs onChange={setTab} value={tab} />
      {creating ? (
        <CreatePlaylistForm
          nextNumber={ownPlaylists.length + 1}
          onCancel={() => setCreating(false)}
        />
      ) : (
        <>
          {tab === 'playlists' && <CollectionsTab onCreate={startCreating} />}
          {tab === 'liked' && <LikedTracksTab />}
          {tab === 'albums' && <CollectionsTab kind="album" onCreate={startCreating} />}
          {tab === 'history' && <HistoryTracks />}
        </>
      )}
    </div>
  )
}
