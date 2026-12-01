import type { Messages } from '../../types'
import type { library as english } from '../en/library'

export const library: Messages<typeof english> = {
  eyebrow: 'Twoja biblioteka',
  title: 'Biblioteka',
  create: 'Utwórz playlistę',
  tabs: {
    label: 'Sekcje biblioteki',
    playlists: 'Playlisty',
    liked: 'Polubione utwory',
    albums: 'Albumy',
    history: 'Historia',
  },
  filter: 'Filtruj bibliotekę',
  sort: {
    label: 'Sortuj według',
    recent: 'Ostatnie',
    alphabetical: 'Alfabetycznie',
  },
  noMatches: 'Nic w bibliotece nie pasuje do „{query}”',
  emptyTitle: 'Twoja biblioteka jest pusta',
  emptyDescription: 'Utwórz playlistę albo zapisz albumy i playlisty, aby je tu znaleźć.',
  albumsEmptyTitle: 'Brak zapisanych albumów',
  albumsEmptyDescription: 'Zapisz album na jego stronie, aby trafił tutaj.',
  historyEmptyTitle: 'Nic jeszcze nie odtworzono',
  historyEmptyDescription: 'Pojawią się tu utwory, których słuchasz.',
  errorTitle: 'Biblioteka jest niedostępna',
  errorDescription: 'Nie udało się wczytać Twojej biblioteki.',
  form: {
    heading: 'Nowa playlista',
    title: 'Tytuł playlisty',
    titlePlaceholder: 'Moja playlista nr {number}',
    description: 'Opis',
    descriptionPlaceholder: 'Dodaj opcjonalny opis',
    public: 'Playlista publiczna',
    submit: 'Utwórz',
    titleRequired: 'Nadaj playliście tytuł',
    titleTooLong: 'Tytuł musi mieć mniej niż 100 znaków',
    descriptionTooLong: 'Opis musi mieć mniej niż 300 znaków',
    created: 'Utworzono playlistę',
  },
}
