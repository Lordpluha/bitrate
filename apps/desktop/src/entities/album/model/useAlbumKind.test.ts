import { describe, expect, it, vi } from 'vitest'
import { useAlbumKind } from './useAlbumKind'

vi.mock('@/shared/i18n/useT', () => ({ useT: () => (key: string) => `t:${key}` }))

describe('useAlbumKind', () => {
  it('labels each release type with its own message', () => {
    const kindOf = useAlbumKind()
    expect(kindOf('ALBUM')).toBe('t:content.kinds.album')
    expect(kindOf('SINGLE')).toBe('t:content.kinds.single')
    expect(kindOf('EP')).toBe('t:content.kinds.ep')
    expect(kindOf('COMPILATION')).toBe('t:content.kinds.compilation')
  })

  it('falls back to the album label when the API gives no type', () => {
    expect(useAlbumKind()(undefined)).toBe('t:content.kinds.album')
  })
})
