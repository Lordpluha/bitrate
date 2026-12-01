import type { Messages } from '../../types'
import type { library as english } from '../en/library'

export const library: Messages<typeof english> = {
  eyebrow: 'Ваша бібліотека',
  title: 'Бібліотека',
  create: 'Створити плейлист',
  tabs: {
    label: 'Розділи бібліотеки',
    playlists: 'Плейлисти',
    liked: 'Улюблені треки',
    albums: 'Альбоми',
    history: 'Історія',
  },
  filter: 'Фільтр бібліотеки',
  sort: {
    label: 'Сортувати',
    recent: 'Нещодавні',
    alphabetical: 'За алфавітом',
  },
  noMatches: 'У бібліотеці немає нічого за запитом «{query}»',
  emptyTitle: 'Ваша бібліотека порожня',
  emptyDescription: 'Створіть плейлист або збережіть альбоми й плейлисти, щоб знайти їх тут.',
  albumsEmptyTitle: 'Немає збережених альбомів',
  albumsEmptyDescription: 'Збережіть альбом на його сторінці, щоб він був тут.',
  historyEmptyTitle: 'Ще нічого не прослухано',
  historyEmptyDescription: 'Тут з’являться треки, які ви слухаєте.',
  errorTitle: 'Бібліотека недоступна',
  errorDescription: 'Не вдалося завантажити вашу бібліотеку.',
  form: {
    heading: 'Новий плейлист',
    title: 'Назва плейлиста',
    titlePlaceholder: 'Мій плейлист №{number}',
    description: 'Опис',
    descriptionPlaceholder: 'Додайте опис за бажанням',
    public: 'Публічний плейлист',
    submit: 'Створити',
    titleRequired: 'Дайте плейлисту назву',
    titleTooLong: 'Назва має бути коротшою за 100 символів',
    descriptionTooLong: 'Опис має бути коротшим за 300 символів',
    created: 'Плейлист створено',
  },
}
