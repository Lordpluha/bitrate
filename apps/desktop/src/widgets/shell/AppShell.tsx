import { Outlet } from '@tanstack/react-router'
import { PlayerHost } from '@/entities/player/ui/PlayerHost'
import { useT } from '@/shared/i18n/useT'
import { LibraryPanel } from '../library-panel/LibraryPanel'
import { NowPlayingPanel } from '../now-playing/NowPlayingPanel'
import { PlayerBar } from '../player-bar/PlayerBar'
import { TopBar } from '../top-bar/TopBar'
import { useShellLayoutStore } from './useShellLayoutStore'

/** The skip link's target: the screen content after the header and the library. */
const MAIN_CONTENT_ID = 'main-content'

/**
 * The design's `Shell/App Layout`: top bar, the workspace card (library, screen, Now Playing)
 * and the player bar, with the one playing element mounted once for the whole session.
 */
export const AppShell = () => {
  const t = useT()
  const nowPlayingHidden = useShellLayoutStore((state) => state.nowPlayingHidden)

  return (
    <div className="flex h-full flex-col gap-3 bg-background p-4 text-foreground">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:p-3 focus:text-primary-foreground"
        href={`#${MAIN_CONTENT_ID}`}
      >
        {t('shell.skipToContent')}
      </a>
      <TopBar />
      <div className="flex min-h-0 flex-1 overflow-hidden rounded-2xl border border-border bg-background-secondary">
        <LibraryPanel />
        <main
          className="min-w-0 flex-1 overflow-y-auto focus:outline-none"
          id={MAIN_CONTENT_ID}
          tabIndex={-1}
        >
          <Outlet />
        </main>
        {!nowPlayingHidden && <NowPlayingPanel />}
      </div>
      <PlayerBar />
      <PlayerHost />
    </div>
  )
}
