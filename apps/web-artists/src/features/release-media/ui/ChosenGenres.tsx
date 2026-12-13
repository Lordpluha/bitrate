import { Button } from '@bitrate/ui-react'
import { type GenreOption, MAX_RECORDING_GENRES } from '@entities/release'
import { useI18n } from '@shared/i18n'
import { X } from 'lucide-react'

interface ChosenGenresProps {
  headingId: string
  chosen: GenreOption[]
  disabled: boolean
  onRemove: (genre: GenreOption) => void
}

/** The genres picked so far for a recording, each removable. */
export function ChosenGenres({
  headingId,
  chosen,
  disabled,
  onRemove,
}: ChosenGenresProps) {
  const { t } = useI18n()
  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <h3 className="text-sm font-medium" id={headingId}>
        {t('media.genres.chosen')} ({chosen.length}/{MAX_RECORDING_GENRES})
      </h3>
      {chosen.length === 0 ? (
        <p className="text-sm text-text-secondary">{t('media.genres.none')}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {chosen.map((genre) => (
            <li
              className="inline-flex items-center gap-1 rounded-full border border-border py-0.5 pr-1 pl-3 text-sm"
              key={genre.id}
            >
              {genre.name}
              <Button
                aria-label={t('media.genres.remove', { genre: genre.name })}
                className="size-6"
                disabled={disabled}
                onClick={() => onRemove(genre)}
                size="icon"
                type="button"
                variant="ghost"
              >
                <X aria-hidden="true" className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
