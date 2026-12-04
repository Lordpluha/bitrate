import type { Messages } from '../../types'
import type { updates as english } from '../en/updates'

export const updates: Messages<typeof english> = {
  title: 'Dostępna jest wersja Bitrate {version}',
  whatsNew: 'Co nowego',
  update: 'Aktualizuj',
  later: 'Później',
  restart: 'Uruchom ponownie',
  status: {
    available: 'Pobieranie zacznie się dopiero po naciśnięciu „Aktualizuj”.',
    downloading: 'Pobieranie…',
    downloadingPercent: 'Pobieranie… {percent}%',
    downloadFailed: 'Nie udało się pobrać aktualizacji. Sprawdź połączenie i spróbuj ponownie.',
    ready: 'Pobrano. Muzyka zatrzyma się na czas ponownego uruchomienia Bitrate.',
    installing: 'Instalowanie… System może poprosić o hasło administratora.',
    installFailed: 'Aktualizacja nie została zainstalowana.',
  },
  about: {
    title: 'O aplikacji',
    version: 'Wersja',
    check: 'Sprawdź aktualizacje',
    checking: 'Sprawdzanie aktualizacji…',
    upToDate: 'Masz najnowszą wersję.',
    checkFailed: 'Nie udało się sprawdzić aktualizacji. Spróbuj później.',
  },
}
