import type { Messages } from '../../types'
import type { social as english } from '../en/social'

export const social: Messages<typeof english> = {
  notifications: {
    title: 'Сповіщення',
    markAllRead: 'Позначити всі прочитаними',
    filters: 'Фільтр сповіщень',
    all: 'Усі',
    followers: 'Підписники',
    releases: 'Релізи',
    playlists: 'Плейлисти',
    unread: 'Непрочитане',
    caughtUpTitle: 'Ви все переглянули',
    caughtUpDescription: 'Тут з’являтимуться нові підписники, релізи й зміни в плейлистах.',
    errorTitle: 'Сповіщення недоступні',
    errorDescription: 'Не вдалося завантажити ваші сповіщення.',
  },
}
