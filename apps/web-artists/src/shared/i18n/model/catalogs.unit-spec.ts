import { beforeEach, describe, expect, it, vi } from 'vitest'

type CatalogsModule = typeof import('./catalogs')

/** A fresh module per test, so no catalog stays loaded from an earlier one. */
let catalogs: CatalogsModule

beforeEach(async () => {
  vi.resetModules()
  catalogs = await import('./catalogs')
})

describe('isCatalogLoaded', () => {
  it('treats English as always loaded', () => {
    expect(catalogs.isCatalogLoaded('en')).toBe(true)
  })

  it('reports another locale as not loaded until loadCatalog brings it in', async () => {
    expect(catalogs.isCatalogLoaded('pl')).toBe(false)

    await catalogs.loadCatalog('pl')

    expect(catalogs.isCatalogLoaded('pl')).toBe(true)
    expect(catalogs.isCatalogLoaded('uk')).toBe(false)
  })
})

describe('catalogFor', () => {
  it('serves English for a locale until its catalog is loaded', async () => {
    const { en } = await import('../messages/en')

    expect(catalogs.catalogFor('uk')).toBe(en)

    await catalogs.loadCatalog('uk')

    expect(catalogs.catalogFor('uk')).not.toBe(en)
    expect(catalogs.catalogFor('uk')['settings.language.title']).toBe('Мова')
  })
})
