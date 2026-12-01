import type { Messages } from '../../types'
import type { common as english } from '../en/common'

export const common: Messages<typeof english> = {
  appName: 'Bitrate',
  retry: 'Спробувати ще раз',
  back: 'Назад',
  close: 'Закрити',
  cancel: 'Скасувати',
  save: 'Зберегти',
  loading: 'Завантаження…',
  goHome: 'На головну',
  states: {
    errorTitle: 'Щось пішло не так',
    errorDescription: 'Не вдалося завантажити. Перевірте з’єднання і спробуйте ще раз.',
    notFoundTitle: 'Тут нічого немає',
    notFoundDescription: 'Цієї сторінки не існує або вона більше недоступна.',
    offlineTitle: 'Немає з’єднання',
    offlineDescription:
      'Bitrate не може зв’язатися з сервером. Відтворення продовжиться після підключення.',
  },
}
