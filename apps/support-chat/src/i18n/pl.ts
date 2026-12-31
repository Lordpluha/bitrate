import type { ChatMessages } from './chat-messages'

export const pl: ChatMessages = {
  open: 'Otwórz czat wsparcia',
  close: 'Zamknij czat wsparcia',
  title: 'Wsparcie Bitrate',
  placeholder: 'Zadaj pytanie',
  send: 'Wyślij',
  emptyTitle: 'W czym możemy pomóc?',
  sources: 'Źródła',
  operator: 'Zespół Bitrate',
  emptyDescription: {
    listener:
      'Pytaj o konto, logowanie, odtwarzanie lub prywatność. Asystent odpowiada na podstawie naszych artykułów pomocy, a w razie potrzeby przejmie człowiek.',
    artist:
      'Pytaj o wydania, prawa, weryfikację lub konto. Asystent odpowiada na podstawie naszych artykułów pomocy, a w razie potrzeby przejmie człowiek.',
  },
  status: {
    waiting_operator: 'Operator odpowie tutaj najszybciej, jak to możliwe.',
    error: 'Coś poszło nie tak. Spróbuj ponownie.',
    limited: 'Za dużo wiadomości. Odczekaj chwilę i spróbuj ponownie.',
    offline: 'Brak połączenia. Sprawdź internet.',
    unavailable: 'Czat jest chwilowo niedostępny. Spróbuj później.',
  },
}
