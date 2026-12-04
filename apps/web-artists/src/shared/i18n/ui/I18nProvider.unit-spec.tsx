import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Locale } from '../model/locale'
import { I18nProvider, useI18n } from './I18nProvider'

const catalogs = vi.hoisted(() => ({
  isCatalogLoaded: vi.fn<(locale: string) => boolean>(),
  loadCatalog: vi.fn<(locale: string) => Promise<void>>(),
}))
vi.mock('../model/catalogs', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../model/catalogs')>()),
  ...catalogs,
}))
vi.mock('../model/saveLocale', () => ({
  saveLocale: vi.fn(() => Promise.resolve()),
}))

function Switcher({ to }: { to: Locale }) {
  const { setLocale } = useI18n()
  return (
    <button onClick={() => setLocale(to)} type="button">
      {to}
    </button>
  )
}

function ActiveLocale() {
  return <output>{useI18n().locale}</output>
}

const renderSwitchers = () =>
  render(
    <I18nProvider initialLocale="en">
      <Switcher to="uk" />
      <Switcher to="pl" />
      <ActiveLocale />
    </I18nProvider>,
  )

describe('I18nProvider', () => {
  beforeEach(() => {
    catalogs.isCatalogLoaded.mockReturnValue(false)
    catalogs.loadCatalog.mockReset()
  })

  it('keeps the current language until the new one has loaded', async () => {
    const pending = Promise.withResolvers<void>()
    catalogs.loadCatalog.mockReturnValue(pending.promise)
    renderSwitchers()

    await userEvent.click(screen.getByText('uk'))
    expect(screen.getByRole('status')).toHaveTextContent('en')

    await act(async () => pending.resolve())
    expect(screen.getByRole('status')).toHaveTextContent('uk')
  })

  it('applies the latest choice when an earlier one loads last', async () => {
    const slow = Promise.withResolvers<void>()
    catalogs.loadCatalog.mockImplementation((locale) =>
      locale === 'uk' ? slow.promise : Promise.resolve(),
    )
    renderSwitchers()

    await userEvent.click(screen.getByText('uk'))
    await userEvent.click(screen.getByText('pl'))
    await act(async () => slow.resolve())

    expect(screen.getByRole('status')).toHaveTextContent('pl')
  })

  it('stays in the current language when the new one fails to load', async () => {
    catalogs.loadCatalog.mockRejectedValue(new Error('offline'))
    renderSwitchers()

    await userEvent.click(screen.getByText('uk'))

    expect(screen.getByRole('status')).toHaveTextContent('en')
  })
})
