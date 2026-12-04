import type { enUpdates } from '../en/updates'

export const plUpdates: Record<keyof typeof enUpdates, string> = {
  'updates.title': 'Dostępna jest wersja Bitrate {version}',
  'updates.whatsNew': 'Co nowego',
  'updates.update': 'Aktualizuj',
  'updates.later': 'Później',
  'updates.install': 'Zainstaluj',
  'updates.available': 'Pobieranie zacznie się dopiero po naciśnięciu „Aktualizuj”.',
  'updates.downloading': 'Pobieranie…',
  'updates.downloadingPercent': 'Pobieranie… {percent}%',
  'updates.downloadFailed': 'Nie udało się pobrać aktualizacji. Sprawdź połączenie i spróbuj ponownie.',
  'updates.ready': 'Pobrano. Muzyka zatrzyma się na czas aktualizacji Bitrate.',
  'updates.installing': 'Potwierdź instalację w oknie Androida.',
  'updates.installFailed': 'Aktualizacja nie została zainstalowana.',
  'updates.check': 'Sprawdź aktualizacje',
  'updates.checking': 'Sprawdzanie aktualizacji…',
  'updates.upToDate': 'Masz najnowszą wersję.',
  'updates.checkFailed': 'Nie udało się sprawdzić aktualizacji. Spróbuj później.',
}
