'use client'

import { cn } from '@bitrate/ui-react'
import { menuItemClassName, menuPanelClassName } from '@shared/ui'
import { Ban, EyeOff, ListPlus, Pause, Play, Radio, Trash2 } from 'lucide-react'
import { createPortal } from 'react-dom'
import { useTasteFeedback } from '@/entities/Taste'
import { useTrackContextMenu } from '@/entities/Track/models/useTrackContextMenu'
import type { TrackContextMenuPosition } from '@/entities/Track/models/useTrackContextMenuPosition'
import { useI18n } from '@/shared/i18n'

type TrackContextMenuProps = {
  isPlaying: boolean
  onAddToQueue: () => void
  onClose: () => void
  onPlay: () => void
  onRemove?: () => void
  onStartRadio?: () => void
  position: TrackContextMenuPosition
  trackId: string
}

export const TrackContextMenu = ({
  isPlaying,
  onAddToQueue,
  onClose,
  onPlay,
  onRemove,
  onStartRadio,
  position,
  trackId,
}: TrackContextMenuProps) => {
  const { t } = useI18n()
  const giveFeedback = useTasteFeedback()
  const { handleMenuKeyDown, menuRef, runAction } = useTrackContextMenu(onClose)

  return createPortal(
    <div
      aria-label={t('trackMenu.actions')}
      className={cn('fixed z-[200] w-56', menuPanelClassName)}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={handleMenuKeyDown}
      onPointerDown={(event) => event.stopPropagation()}
      ref={menuRef}
      role="menu"
      style={position}
    >
      <button
        className={menuItemClassName}
        onClick={() => runAction(onPlay)}
        role="menuitem"
        type="button"
      >
        {isPlaying ? (
          <Pause aria-hidden="true" size={17} />
        ) : (
          <Play aria-hidden="true" size={17} />
        )}
        {isPlaying ? t('trackMenu.pause') : t('trackMenu.play')}
      </button>
      <button
        className={menuItemClassName}
        onClick={() => runAction(onAddToQueue)}
        role="menuitem"
        type="button"
      >
        <ListPlus aria-hidden="true" size={17} />
        {t('trackMenu.addToQueue')}
      </button>
      {onStartRadio ? (
        <button
          className={menuItemClassName}
          onClick={() => runAction(onStartRadio)}
          role="menuitem"
          type="button"
        >
          <Radio aria-hidden="true" size={17} />
          {t('radio.start')}
        </button>
      ) : null}
      {onRemove ? (
        <button
          className={menuItemClassName}
          onClick={() => runAction(onRemove)}
          role="menuitem"
          type="button"
        >
          <Trash2 aria-hidden="true" size={17} />
          {t('trackMenu.remove')}
        </button>
      ) : null}
      <div className="mx-2 my-1 border-t border-border" />
      <button
        className={menuItemClassName}
        onClick={() =>
          runAction(() =>
            giveFeedback({
              feedback: 'notInterested',
              id: trackId,
              kind: 'tracks',
            }),
          )
        }
        role="menuitem"
        type="button"
      >
        <Ban aria-hidden="true" size={17} />
        {t('taste.notInterested')}
      </button>
      <button
        className={menuItemClassName}
        onClick={() =>
          runAction(() =>
            giveFeedback({
              feedback: 'exclusion',
              id: trackId,
              kind: 'tracks',
            }),
          )
        }
        role="menuitem"
        type="button"
      >
        <EyeOff aria-hidden="true" size={17} />
        {t('taste.exclusion')}
      </button>
    </div>,
    document.body,
  )
}
