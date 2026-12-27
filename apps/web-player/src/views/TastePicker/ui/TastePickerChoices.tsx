import { cn } from '@bitrate/ui-react'
import {
  MAX_PICKED_ARTISTS,
  MAX_PICKED_GENRES,
  type TastePicker,
  type TastePickerGenre,
} from '@entities/Taste'
import { useI18n } from '@/shared/i18n'
import { ArtistChoice } from '@/views/TastePicker/ui/ArtistChoice'
import { GenreChoice } from '@/views/TastePicker/ui/GenreChoice'

type TastePickerChoicesProps = {
  artistIds: readonly string[]
  genreIds: readonly string[]
  isArtistLimitReached: boolean
  /** The artists are being refetched for newly picked genres. */
  isArtistsUpdating: boolean
  isGenreLimitReached: boolean
  onToggleArtist: (id: string) => void
  onToggleGenre: (genre: TastePickerGenre) => void
  picker: TastePicker
}

/** The two pick lists: genres, then the artists that follow from them. */
export const TastePickerChoices = ({
  artistIds,
  genreIds,
  isArtistLimitReached,
  isArtistsUpdating,
  isGenreLimitReached,
  onToggleArtist,
  onToggleGenre,
  picker,
}: TastePickerChoicesProps) => {
  const { t } = useI18n()

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="taste-genres" className="flex flex-col gap-4">
        <header className="flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-bold text-foreground" id="taste-genres">
            {t('picker.genres')}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t('picker.genres.limit', { count: MAX_PICKED_GENRES })}
          </p>
        </header>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {picker.genres.map((genre) => {
            const selected = genreIds.includes(genre.id)
            return (
              <GenreChoice
                disabled={!selected && isGenreLimitReached}
                genre={genre}
                key={genre.id}
                onToggle={() => onToggleGenre(genre)}
                selected={selected}
              />
            )
          })}
        </div>
      </section>
      <section
        aria-busy={isArtistsUpdating}
        aria-labelledby="taste-artists"
        className="flex flex-col gap-4"
      >
        <header className="flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-bold text-foreground" id="taste-artists">
            {t('picker.artists')}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t('picker.artists.limit', { count: MAX_PICKED_ARTISTS })}
          </p>
        </header>
        {picker.artists.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('picker.artists.none')}
          </p>
        ) : (
          <div
            className={cn(
              'grid grid-cols-3 gap-4 transition-opacity sm:grid-cols-5 lg:grid-cols-6',
              isArtistsUpdating && 'opacity-60',
            )}
          >
            {picker.artists.map((artist) => {
              const selected = artistIds.includes(artist.id)
              return (
                <ArtistChoice
                  artist={artist}
                  disabled={!selected && isArtistLimitReached}
                  key={artist.id}
                  onToggle={() => onToggleArtist(artist.id)}
                  selected={selected}
                />
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
