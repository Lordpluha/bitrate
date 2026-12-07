import { Button } from '@bitrate/ui-react'
import { type GenreOption, useGenreSuggestions } from '@entities/release'
import { useI18n } from '@shared/i18n'
import { Plus } from 'lucide-react'

interface GenreSuggestionsProps {
  headingId: string
  releaseId: string
  trackId: string
  chosenIds: ReadonlySet<string>
  /** No more genres fit, so suggestions cannot be added. */
  full: boolean
  disabled: boolean
  onPick: (genre: GenreOption) => void
}

/**
 * Genres the API suggests for the recording, as one-tap chips. Nothing is chosen until the
 * artist taps one; while loading, on a failed read or with nothing to suggest it renders
 * nothing, because suggestions are only a shortcut to the picker below.
 */
export function GenreSuggestions({
  headingId,
  releaseId,
  trackId,
  chosenIds,
  full,
  disabled,
  onPick,
}: GenreSuggestionsProps) {
  const { t } = useI18n()
  const suggestions = useGenreSuggestions(releaseId, trackId)
  const open = (suggestions.data ?? []).filter(
    ({ genre }) => !chosenIds.has(genre.id),
  )
  if (open.length === 0) return null

  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <h3 className="text-sm font-medium" id={headingId}>
        {t('media.genres.suggested')}
      </h3>
      <ul className="flex flex-wrap gap-2">
        {open.map(({ genre, source }) => {
          const reason = t(`media.genres.source.${source}`)
          return (
            <li key={genre.id}>
              <Button
                aria-label={t('media.genres.suggest', {
                  genre: genre.name,
                  source: reason,
                })}
                className="rounded-full"
                disabled={disabled || full}
                onClick={() => onPick(genre)}
                size="sm"
                title={reason}
                type="button"
                variant="outline"
              >
                <Plus aria-hidden="true" className="size-3.5" />
                {genre.name}
              </Button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
