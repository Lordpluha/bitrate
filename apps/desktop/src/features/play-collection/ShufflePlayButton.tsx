import { Shuffle } from 'lucide-react'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import { useT } from '@/shared/i18n/useT'
import type { usePlayCollection } from './usePlayCollection'

export type ShufflePlayButtonProps = {
  player: ReturnType<typeof usePlayCollection>
}

/** Turns shuffle on and plays the collection from a random track; shows when shuffle is on. */
export const ShufflePlayButton = ({ player }: ShufflePlayButtonProps) => {
  const t = useT()
  const shuffle = usePlayerStore((state) => state.shuffle)
  const toggleShuffle = usePlayerStore((state) => state.toggleShuffle)

  const onClick = () => {
    if (!shuffle) toggleShuffle()
    if (!player.isCurrent) void player.playFrom(0)
  }

  return (
    <button
      aria-label={t('content.shuffle')}
      aria-pressed={shuffle}
      className={`inline-flex size-10 items-center justify-center rounded-full hover:text-foreground ${shuffle ? 'text-primary' : 'text-muted-foreground'}`}
      onClick={onClick}
      title={t('content.shuffle')}
      type="button"
    >
      <Shuffle aria-hidden="true" className="size-[26px]" />
    </button>
  )
}
