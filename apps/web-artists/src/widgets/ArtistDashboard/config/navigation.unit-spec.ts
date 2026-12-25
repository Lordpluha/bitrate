import { ROUTES } from '@shared/routes/routes'
import { describe, expect, it } from 'vitest'
import { dashboardNavigation } from './navigation'

describe('dashboardNavigation', () => {
  it('links every dashboard section in sidebar order', () => {
    expect(dashboardNavigation.map(({ page, to }) => [page, to])).toEqual([
      ['dashboard', ROUTES.dashboard.home],
      ['music', ROUTES.dashboard.music],
      ['distribution', ROUTES.dashboard.distribution],
      ['analytics', ROUTES.dashboard.analytics],
      ['profile', ROUTES.dashboard.profile],
      ['settings', ROUTES.dashboard.settings],
    ])
  })

  it('labels each item with its own navigation key and gives it a distinct icon', () => {
    for (const item of dashboardNavigation) {
      expect(item.label).toBe(`shell.nav.${item.page}`)
      expect(item.icon).toBeTruthy()
    }
    const icons = new Set(dashboardNavigation.map((item) => item.icon))
    expect(icons.size).toBe(dashboardNavigation.length)
  })
})
