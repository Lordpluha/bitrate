import type { Messages } from '../../types'
import type { shell as english } from '../en/shell'

export const shell: Messages<typeof english> = {
  skipToContent: 'Przejdź do treści',
  back: 'Wstecz',
  forward: 'Dalej',
  searchPlaceholder: 'Szukaj muzyki…',
  notifications: 'Powiadomienia',
  account: 'Konto',
  library: 'Twoja biblioteka',
  expandLibrary: 'Rozwiń bibliotekę',
  collapseLibrary: 'Zwiń bibliotekę',
  nav: {
    home: 'Strona główna',
    search: 'Szukaj',
    likedSongs: 'Polubione utwory',
    recents: 'Ostatnie',
  },
  playlists: 'Playlisty',
  libraryEmpty: 'Tu pojawią się zapisane playlisty i albumy.',
  kind: {
    playlist: 'Playlista',
    album: 'Album',
  },
  nowPlaying: 'Teraz gra',
  upNext: 'Następne',
  clearQueue: 'Wyczyść',
  queueEmpty: 'Po tym utworze kolejka jest pusta.',
  like: 'Dodaj do polubionych',
  unlike: 'Usuń z polubionych',
  lyrics: 'Tekst',
  queue: 'Kolejka',
  menu: {
    profile: 'Profil',
    friends: 'Znajomi',
    stats: 'Twoje słuchanie',
    settings: 'Ustawienia',
    theme: 'Motyw',
    logout: 'Wyloguj się',
  },
  themes: {
    dark: 'Ciemny',
    light: 'Jasny',
    dim: 'Przygaszony',
  },
}
