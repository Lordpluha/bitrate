import type { enUpdates } from '../en/updates'

export const ukUpdates: Record<keyof typeof enUpdates, string> = {
  'updates.title': 'Доступна версія Bitrate {version}',
  'updates.whatsNew': 'Що нового',
  'updates.update': 'Оновити',
  'updates.later': 'Пізніше',
  'updates.install': 'Встановити',
  'updates.available': 'Завантаження почнеться лише після натискання «Оновити».',
  'updates.downloading': 'Завантаження…',
  'updates.downloadingPercent': 'Завантаження… {percent}%',
  'updates.downloadFailed': 'Не вдалося завантажити оновлення. Перевірте з’єднання та спробуйте ще раз.',
  'updates.ready': 'Завантажено. Музика зупиниться, поки Bitrate оновлюється.',
  'updates.installing': 'Підтвердьте встановлення у вікні Android.',
  'updates.installFailed': 'Оновлення не встановлено.',
  'updates.check': 'Перевірити оновлення',
  'updates.checking': 'Перевіряємо оновлення…',
  'updates.upToDate': 'У вас найновіша версія.',
  'updates.checkFailed': 'Не вдалося перевірити оновлення. Спробуйте пізніше.',
}
