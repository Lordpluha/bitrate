'use client'

import {
  MAX_PICKED_ARTISTS,
  MAX_PICKED_GENRES,
  type TastePicker,
  type TastePickerGenre,
} from '@entities/Taste'
import { useCallback, useState } from 'react'
import { toggleWithin } from '@/views/TastePicker/model/toggleWithin'

type Selection = {
  artistIds: string[]
  genreIds: string[]
  /** Slugs of every genre seen, so the artist query can name the picked ones. */
  slugById: Record<string, string>
}

const slugsOf = (genres: readonly TastePickerGenre[]) =>
  Object.fromEntries(genres.map((genre) => [genre.id, genre.slug]))

/**
 * The genres and artists picked on this screen. Earlier picks arrive with the first answer and
 * are taken once, so a later refetch (artists following new genres) keeps what the listener did.
 */
export const useTasteSelection = () => {
  const [selection, setSelection] = useState<Selection | null>(null)
  const current = selection ?? { artistIds: [], genreIds: [], slugById: {} }

  const adoptEarlierPicks = useCallback((picker: TastePicker) => {
    setSelection(
      (previous) =>
        previous ?? {
          artistIds: picker.followedArtistIds.slice(0, MAX_PICKED_ARTISTS),
          genreIds: picker.pickedGenreIds.slice(0, MAX_PICKED_GENRES),
          slugById: slugsOf(picker.genres),
        },
    )
  }, [])

  const toggleGenre = (genre: TastePickerGenre) =>
    setSelection({
      ...current,
      genreIds: toggleWithin({
        id: genre.id,
        ids: current.genreIds,
        max: MAX_PICKED_GENRES,
      }),
      slugById: { ...current.slugById, [genre.id]: genre.slug },
    })

  const toggleArtist = (id: string) =>
    setSelection({
      ...current,
      artistIds: toggleWithin({
        id,
        ids: current.artistIds,
        max: MAX_PICKED_ARTISTS,
      }),
    })

  return {
    adoptEarlierPicks,
    artistIds: current.artistIds,
    genreIds: current.genreIds,
    genreSlugs: current.genreIds.flatMap((id) => {
      const slug = current.slugById[id]
      return slug ? [slug] : []
    }),
    isArtistLimitReached: current.artistIds.length >= MAX_PICKED_ARTISTS,
    isGenreLimitReached: current.genreIds.length >= MAX_PICKED_GENRES,
    toggleArtist,
    toggleGenre,
  }
}
