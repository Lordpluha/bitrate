import type { Messages } from '../../types'
import type { search as english } from '../en/search'

export const search: Messages<typeof english> = {
  browseAll: 'Огляд усього',
  browseEmptyTitle: 'Поки нічого переглядати',
  browseEmptyDescription: 'Жанри з’являться тут, коли каталог зросте.',
  filters: 'Фільтр результатів',
  all: 'Усе',
  types: {
    tracks: 'Пісні',
    artists: 'Виконавці',
    albums: 'Альбоми',
    playlists: 'Плейлисти',
  },
  topResult: 'Найкращий результат',
  song: 'Пісня',
  noResultsTitle: 'Нічого не знайдено за запитом «{query}»',
  noResultsDescription: 'Перевірте написання або спробуйте менше чи інші ключові слова.',
  errorTitle: 'Пошук недоступний',
  errorDescription: 'Під час пошуку щось пішло не так. Спробуйте ще раз за мить.',
  category: 'Категорія',
  popularIn: 'Популярне: {name}',
  categoryEmptyTitle: 'У цьому жанрі ще немає плейлистів',
  categoryEmptyDescription: 'Тут з’являться публічні плейлисти з цим жанром.',
}
