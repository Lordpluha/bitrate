import type { Messages } from '../../types'
import type { search as english } from '../en/search'

export const search: Messages<typeof english> = {
  browseAll: 'Przeglądaj wszystko',
  browseEmptyTitle: 'Na razie nie ma czego przeglądać',
  browseEmptyDescription: 'Gatunki pojawią się tu, gdy katalog się rozrośnie.',
  filters: 'Filtruj wyniki',
  all: 'Wszystko',
  types: {
    tracks: 'Utwory',
    artists: 'Wykonawcy',
    albums: 'Albumy',
    playlists: 'Playlisty',
  },
  topResult: 'Najlepszy wynik',
  song: 'Utwór',
  noResultsTitle: 'Brak wyników dla „{query}”',
  noResultsDescription: 'Sprawdź pisownię albo użyj mniejszej liczby lub innych słów.',
  errorTitle: 'Wyszukiwanie jest niedostępne',
  errorDescription: 'Coś poszło nie tak podczas wyszukiwania. Spróbuj ponownie za chwilę.',
  category: 'Kategoria',
  popularIn: 'Popularne: {name}',
  categoryEmptyTitle: 'W tym gatunku nie ma jeszcze playlist',
  categoryEmptyDescription: 'Pojawią się tu publiczne playlisty z tym gatunkiem.',
}
