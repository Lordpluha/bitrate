import { describe, expect, it } from 'vitest'
import { toPlayerCatalogPath, toPublicCatalogPath } from './catalogTwins'

describe('toPublicCatalogPath', () => {
  it('maps a player artist or album page to its public twin', () => {
    expect(toPublicCatalogPath('/main/artist/luma_vale')).toBe(
      '/artist/luma_vale',
    )
    expect(toPublicCatalogPath('/main/album/night-drive')).toBe(
      '/album/night-drive',
    )
  })

  it('ignores nested pages under an artist or album', () => {
    expect(toPublicCatalogPath('/main/artist/luma_vale/tracks')).toBeNull()
  })

  it('ignores paths outside the player, even when the tail looks like a twin', () => {
    expect(toPublicCatalogPath('/foo/artist/luma_vale')).toBeNull()
    /* same length as `/main`, so the tail after it is a valid public path */
    expect(toPublicCatalogPath('/play/artist/luma_vale')).toBeNull()
    expect(toPublicCatalogPath('/artist/luma_vale')).toBeNull()
  })

  it('ignores other player pages', () => {
    expect(toPublicCatalogPath('/main/charts')).toBeNull()
  })
})

describe('toPlayerCatalogPath', () => {
  it('maps a public artist or album page to its player twin', () => {
    expect(toPlayerCatalogPath('/album/night-drive')).toBe(
      '/main/album/night-drive',
    )
  })

  it('ignores nested and unrelated paths', () => {
    expect(toPlayerCatalogPath('/album/night-drive/extra')).toBeNull()
    expect(toPlayerCatalogPath('/playlist/mix')).toBeNull()
  })
})
