import type { Messages } from '../../types'
import type { settings as english } from '../en/settings'

export const settings: Messages<typeof english> = {
  title: 'Ustawienia',
  thisDevice: 'To urządzenie',
  account: {
    title: 'Konto',
    email: 'Adres e-mail',
    verified: 'Zweryfikowany',
    unverified: 'Niezweryfikowany',
  },
  audio: {
    title: 'Jakość dźwięku',
    quality: 'Jakość strumieniowania',
    qualities: {
      automatic: 'Automatyczna',
      low: 'Niska',
      normal: 'Normalna',
      high: 'Wysoka',
      'very-high': 'Bardzo wysoka',
    },
    normalize: 'Normalizuj głośność',
    normalizeDescription: 'Ten sam poziom głośności dla wszystkich utworów',
  },
  playback: {
    title: 'Odtwarzanie',
    autoplay: 'Autoodtwarzanie',
    autoplayDescription: 'Graj podobne utwory, gdy Twoja muzyka się skończy',
  },
  appearance: {
    title: 'Wygląd',
    theme: 'Motyw',
    language: 'Język',
    languageDescription: 'Język używany w całej aplikacji',
    languages: {
      en: 'English',
      uk: 'Українська',
      pl: 'Polski',
    },
  },
  activity: {
    title: 'Aktywność słuchania',
    share: 'Pokazuj, czego słucham',
    shareDescription: 'Inni widzą, czego słuchasz, i mogą porównać aktywność słuchania.',
  },
  visibility: {
    title: 'Co inni widzą na Twoim profilu',
    followers: 'Obserwujący i obserwowani',
    followersDescription: 'Inni widzą, kto Cię obserwuje i kogo obserwujesz.',
    playlists: 'Playlisty na profilu',
    playlistsDescription: 'Inni widzą playlisty dodane do Twojego profilu.',
  },
  privacy: {
    title: 'Prywatność konta',
    explicit: 'Treści dla dorosłych',
    explicitDescription: 'Zezwalaj na utwory oznaczone jako treści dla dorosłych.',
    privateSession: 'Sesja prywatna',
    privateSessionDescription: 'Ukryj swoją aktywność słuchania na tym koncie.',
  },
  errorTitle: 'Ustawienia są niedostępne',
  errorDescription: 'Nie udało się wczytać Twoich ustawień.',
}
