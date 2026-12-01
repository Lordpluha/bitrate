import { Button } from '@bitrate/ui-react'
import { ListMusic } from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { selectCurrentTrack, selectUpNext } from '@/entities/player/model/selectors'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import { useT } from '@/shared/i18n/useT'
import { StateMessage } from '@/shared/ui/StateMessage'
import { QueueTrackRow } from './ui/QueueTrackRow'

/**
 * `Queue`: what plays now and everything after it, in play order. A row plays from there or
 * leaves the queue; Clear queue keeps only the current track.
 */
export const QueueScreen = () => {
  const t = useT()
  const current = usePlayerStore(selectCurrentTrack)
  const upNext = usePlayerStore(useShallow(selectUpNext))
  const position = usePlayerStore((state) => state.position)
  const contextName = usePlayerStore((state) => state.context?.name ?? null)
  const { skipTo, removeAt, clearUpNext } = usePlayerStore(
    useShallow(({ skipTo, removeAt, clearUpNext }) => ({ skipTo, removeAt, clearUpNext })),
  )

  if (!current) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <StateMessage
          description={t('library.queue.emptyDescription')}
          icon={ListMusic}
          title={t('library.queue.emptyTitle')}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-8">
      <header className="flex items-center justify-between gap-4">
        <h1 className="font-display font-semibold text-[34px] text-foreground">
          {t('library.queue.title')}
        </h1>
        {upNext.length > 0 && (
          <Button onClick={clearUpNext} size="sm" variant="ghost">
            {t('library.queue.clear')}
          </Button>
        )}
      </header>
      <section className="flex flex-col gap-3">
        <h2 className="font-display font-semibold text-[20px] text-foreground">
          {t('library.queue.nowPlaying')}
        </h2>
        <table className="w-full table-fixed border-separate border-spacing-0">
          <tbody>
            <QueueTrackRow playing position={1} track={current} />
          </tbody>
        </table>
      </section>
      {upNext.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display font-semibold text-[20px] text-foreground">
            {contextName
              ? t('library.queue.nextFrom', { name: contextName })
              : t('library.queue.next')}
          </h2>
          <table className="w-full table-fixed border-separate border-spacing-0">
            <tbody>
              {upNext.map((track, offset) => {
                /* A track can be queued twice, so a row is its slot in the play order. */
                const slot = position + offset + 1
                return (
                  <QueueTrackRow
                    key={`${slot}:${track.id}`}
                    onPlay={() => skipTo(slot)}
                    onRemove={() => removeAt(slot)}
                    position={offset + 1}
                    track={track}
                  />
                )
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  )
}
