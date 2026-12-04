import { useShallow } from 'zustand/react/shallow'
import { selectUpNext } from '@/entities/player/model/selectors'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import { useT } from '@/shared/i18n/useT'
import { QueueRow } from './QueueRow'

/** How many upcoming tracks Now Playing lists; the Queue screen shows them all. */
const UP_NEXT_LIMIT = 5

/** The next few tracks, with Clear and a remove control on each. */
export const UpNext = () => {
  const t = useT()
  const upNext = usePlayerStore(useShallow(selectUpNext))
  const position = usePlayerStore((state) => state.position)
  const removeAt = usePlayerStore((state) => state.removeAt)
  const clearUpNext = usePlayerStore((state) => state.clearUpNext)
  /* A track can be queued twice, so a row is identified by its slot in the play order. */
  const slots = upNext
    .slice(0, UP_NEXT_LIMIT)
    .map((track, offset) => ({ slot: position + offset + 1, track }))

  return (
    <section className="flex flex-col">
      <div className="flex h-[30px] items-center justify-between">
        <h3 className="font-sans font-semibold text-foreground text-xs uppercase">
          {t('shell.upNext')}
        </h3>
        {upNext.length > 0 && (
          <button
            className="text-accent text-xs hover:underline"
            onClick={clearUpNext}
            type="button"
          >
            {t('shell.clearQueue')}
          </button>
        )}
      </div>
      {upNext.length === 0 ? (
        <p className="py-3 text-muted-foreground text-xs">{t('shell.queueEmpty')}</p>
      ) : (
        <ul>
          {slots.map(({ slot, track }) => (
            <QueueRow
              key={`${slot}:${track.id}`}
              onRemove={() => removeAt(slot)}
              removeLabel={t('common.close')}
              track={track}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
