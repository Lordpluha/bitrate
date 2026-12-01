import { ListMusic, MicVocal, PanelRight } from 'lucide-react'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { AppLink } from '@/shared/ui/AppLink'
import { IconButton } from '@/shared/ui/IconButton'
import { useShellLayoutStore } from '../shell/useShellLayoutStore'

const linkClass =
  'inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground'

/** The player bar's right side: lyrics, queue, volume and the Now Playing panel. */
export const PlayerActions = () => {
  const t = useT()
  const nowPlayingHidden = useShellLayoutStore((state) => state.nowPlayingHidden)
  const toggleNowPlaying = useShellLayoutStore((state) => state.toggleNowPlaying)

  return (
    <div className="flex w-[320px] items-center justify-end gap-2">
      <AppLink
        aria-label={t('shell.lyrics')}
        className={linkClass}
        href={ROUTES.lyrics}
        title={t('shell.lyrics')}
      >
        <MicVocal aria-hidden="true" className="size-[17px]" />
      </AppLink>
      <AppLink
        aria-label={t('shell.queue')}
        className={linkClass}
        href={ROUTES.queue}
        title={t('shell.queue')}
      >
        <ListMusic aria-hidden="true" className="size-[17px]" />
      </AppLink>
      <bitrate-player-volume />
      <IconButton
        active={!nowPlayingHidden}
        icon={PanelRight}
        label={t('shell.nowPlaying')}
        onClick={toggleNowPlaying}
      />
    </div>
  )
}
