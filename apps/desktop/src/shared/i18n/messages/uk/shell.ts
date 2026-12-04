import type { Messages } from '../../types'
import type { shell as english } from '../en/shell'

export const shell: Messages<typeof english> = {
  skipToContent: 'Перейти до вмісту',
  back: 'Назад',
  forward: 'Вперед',
  searchPlaceholder: 'Шукати музику…',
  notifications: 'Сповіщення',
  account: 'Обліковий запис',
  library: 'Ваша бібліотека',
  expandLibrary: 'Розгорнути бібліотеку',
  collapseLibrary: 'Згорнути бібліотеку',
  nav: {
    home: 'Головна',
    search: 'Пошук',
    likedSongs: 'Улюблені пісні',
    recents: 'Нещодавні',
  },
  playlists: 'Плейлисти',
  libraryEmpty: 'Тут з’являться плейлисти й альбоми, які ви збережете.',
  kind: {
    playlist: 'Плейлист',
    album: 'Альбом',
  },
  nowPlaying: 'Зараз грає',
  upNext: 'Далі',
  clearQueue: 'Очистити',
  queueEmpty: 'Після цього треку нічого немає в черзі.',
  like: 'Додати до улюблених',
  unlike: 'Прибрати з улюблених',
  lyrics: 'Текст пісні',
  queue: 'Черга',
  menu: {
    profile: 'Профіль',
    friends: 'Друзі',
    stats: 'Ваша статистика',
    settings: 'Налаштування',
    theme: 'Тема',
    logout: 'Вийти',
  },
  themes: {
    dark: 'Темна',
    light: 'Світла',
    dim: 'Приглушена',
  },
}
