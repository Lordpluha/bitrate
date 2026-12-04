import type { Messages } from '../../types'
import type { updates as english } from '../en/updates'

export const updates: Messages<typeof english> = {
  title: 'Доступна версія Bitrate {version}',
  whatsNew: 'Що нового',
  update: 'Оновити',
  later: 'Пізніше',
  restart: 'Перезапустити',
  status: {
    available: 'Завантаження почнеться лише після натискання «Оновити».',
    downloading: 'Завантаження…',
    downloadingPercent: 'Завантаження… {percent}%',
    downloadFailed: 'Не вдалося завантажити оновлення. Перевірте з’єднання та спробуйте ще раз.',
    ready: 'Завантажено. Музика зупиниться, поки Bitrate перезапускається.',
    installing: 'Встановлення… Система може запитати пароль адміністратора.',
    installFailed: 'Оновлення не встановлено.',
  },
  about: {
    title: 'Про застосунок',
    version: 'Версія',
    check: 'Перевірити оновлення',
    checking: 'Перевіряємо оновлення…',
    upToDate: 'У вас найновіша версія.',
    checkFailed: 'Не вдалося перевірити оновлення. Спробуйте пізніше.',
  },
}
