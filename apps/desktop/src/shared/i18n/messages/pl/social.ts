import type { Messages } from '../../types'
import type { social as english } from '../en/social'

export const social: Messages<typeof english> = {
  notifications: {
    title: 'Powiadomienia',
    markAllRead: 'Oznacz wszystkie jako przeczytane',
    filters: 'Filtruj powiadomienia',
    all: 'Wszystkie',
    followers: 'Obserwujący',
    releases: 'Wydania',
    playlists: 'Playlisty',
    unread: 'Nieprzeczytane',
    caughtUpTitle: 'Wszystko przejrzane',
    caughtUpDescription: 'Pojawią się tu nowi obserwujący, wydania i zmiany w playlistach.',
    errorTitle: 'Powiadomienia są niedostępne',
    errorDescription: 'Nie udało się wczytać Twoich powiadomień.',
  },
}
