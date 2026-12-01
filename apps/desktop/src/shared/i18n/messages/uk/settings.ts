import type { Messages } from '../../types'
import type { settings as english } from '../en/settings'

export const settings: Messages<typeof english> = {
  title: 'Налаштування',
  thisDevice: 'Цей пристрій',
  account: {
    title: 'Обліковий запис',
    email: 'Електронна пошта',
    verified: 'Підтверджено',
    unverified: 'Не підтверджено',
  },
  audio: {
    title: 'Якість звуку',
    quality: 'Якість потокового відтворення',
    qualities: {
      automatic: 'Автоматично',
      low: 'Низька',
      normal: 'Звичайна',
      high: 'Висока',
      'very-high': 'Дуже висока',
    },
    normalize: 'Нормалізувати гучність',
    normalizeDescription: 'Однаковий рівень гучності для всіх пісень',
  },
  playback: {
    title: 'Відтворення',
    autoplay: 'Автовідтворення',
    autoplayDescription: 'Продовжувати схожими піснями, коли ваша музика закінчиться',
  },
  appearance: {
    title: 'Вигляд',
    theme: 'Тема',
    language: 'Мова',
    languageDescription: 'Мова, якою говорить застосунок',
    languages: {
      en: 'English',
      uk: 'Українська',
      pl: 'Polski',
    },
  },
  activity: {
    title: 'Активність прослуховування',
    share: 'Показувати, що я слухаю',
    shareDescription: 'Люди бачать, що ви слухаєте, і можуть порівнювати прослуховування.',
  },
  visibility: {
    title: 'Що інші бачать у вашому профілі',
    followers: 'Підписники та підписки',
    followersDescription: 'Люди бачать, хто стежить за вами і за ким стежите ви.',
    playlists: 'Плейлисти в профілі',
    playlistsDescription: 'Люди бачать плейлисти, які ви додали до профілю.',
  },
  privacy: {
    title: 'Приватність облікового запису',
    explicit: 'Відвертий вміст',
    explicitDescription: 'Дозволити треки з позначкою «відвертий вміст».',
    privateSession: 'Приватний сеанс',
    privateSessionDescription: 'Не показувати вашу активність прослуховування.',
  },
  errorTitle: 'Налаштування недоступні',
  errorDescription: 'Не вдалося завантажити ваші налаштування.',
}
