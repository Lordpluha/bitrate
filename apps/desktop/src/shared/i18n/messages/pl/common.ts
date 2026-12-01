import type { Messages } from '../../types'
import type { common as english } from '../en/common'

export const common: Messages<typeof english> = {
  appName: 'Bitrate',
  retry: 'Spróbuj ponownie',
  back: 'Wstecz',
  close: 'Zamknij',
  cancel: 'Anuluj',
  save: 'Zapisz',
  loading: 'Ładowanie…',
  goHome: 'Strona główna',
  states: {
    errorTitle: 'Coś poszło nie tak',
    errorDescription: 'Nie udało się tego wczytać. Sprawdź połączenie i spróbuj ponownie.',
    notFoundTitle: 'Nic tu nie ma',
    notFoundDescription: 'Ta strona nie istnieje lub nie jest już dostępna.',
    offlineTitle: 'Jesteś offline',
    offlineDescription:
      'Bitrate nie może połączyć się z serwerem. Odtwarzanie wznowi się po połączeniu.',
  },
}
