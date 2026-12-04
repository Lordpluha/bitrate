import '@testing-library/jest-dom/vitest'
import { loadCatalog } from '@shared/i18n/model/catalogs'
import { supportedLocales } from '@shared/i18n/model/locale'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom has no PointerEvent; Base UI builds one when a checkbox is activated.
window.PointerEvent ??=
  class PointerEvent extends MouseEvent {} as typeof window.PointerEvent

// The app loads a language before rendering in it; specs read all of them synchronously.
await Promise.all(supportedLocales.map(loadCatalog))

afterEach(cleanup)
