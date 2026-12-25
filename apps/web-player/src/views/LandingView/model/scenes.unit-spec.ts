import { describe, expect, it } from 'vitest'
import { isSceneId, LANDING_SCENES } from './scenes'

describe('isSceneId', () => {
  it('accepts every landing scene id, not only the first', () => {
    for (const scene of LANDING_SCENES) expect(isSceneId(scene.id)).toBe(true)
    expect(isSceneId('cta')).toBe(true)
  })

  it('rejects ids that are not landing scenes', () => {
    expect(isSceneId('pricing')).toBe(false)
    expect(isSceneId('')).toBe(false)
    expect(isSceneId('HERO')).toBe(false)
  })
})
