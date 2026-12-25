import * as THREE from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SKIN_FRAG, SURFACE_FRAG, SURFACE_VERT } from '../shaders'
import { buildSignal, look, tokenColor } from './signal.fixture'
import { resetGsap, tweens } from './signal.gsap.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./signal.gsap.fixture')
  return { gsap: fakeGsap }
})

afterEach(resetGsap)

describe('createSignal: building the scene', () => {
  it('nests the surface and its point skin in a spin group inside the moved group', () => {
    const { scene, group, spin, surface, skin } = buildSignal()
    expect(scene.children).toEqual([group])
    expect(group.children).toEqual([spin])
    expect(spin.children).toEqual([surface, skin])
    expect(surface.frustumCulled).toBe(false)
    expect(skin.frustumCulled).toBe(false)
  })

  it('draws the surface double-sided and additive, without writing depth', () => {
    const { surfMat } = buildSignal()
    expect(surfMat.vertexShader).toBe(SURFACE_VERT)
    expect(surfMat.fragmentShader).toBe(SURFACE_FRAG)
    expect(surfMat.transparent).toBe(true)
    expect(surfMat.depthWrite).toBe(false)
    expect(surfMat.side).toBe(THREE.DoubleSide)
    expect(surfMat.blending).toBe(THREE.AdditiveBlending)
  })

  it('draws the skin with the same uniforms, additive and without writing depth', () => {
    const { surfMat, ptsMat } = buildSignal()
    expect(ptsMat.uniforms).toBe(surfMat.uniforms)
    expect(ptsMat.vertexShader).toBe(SURFACE_VERT)
    expect(ptsMat.fragmentShader).toBe(SKIN_FRAG)
    expect(ptsMat.transparent).toBe(true)
    expect(ptsMat.depthWrite).toBe(false)
    expect(ptsMat.blending).toBe(THREE.AdditiveBlending)
  })

  it('starts settled on shape 0 with the default palette', () => {
    const { uniform, api } = buildSignal({ pixelRatio: 2 })
    expect(uniform({ name: 'uTime' })).toBe(0)
    expect(uniform({ name: 'uA' })).toBe(0)
    expect(uniform({ name: 'uB' })).toBe(0)
    expect(uniform({ name: 'uMix' })).toBe(1)
    expect(uniform({ name: 'uAmp' })).toBe(0.18)
    expect(uniform({ name: 'uTwist' })).toBe(0)
    expect(uniform({ name: 'uPx' })).toBe(40)
    expect(uniform({ name: 'uAlpha' })).toBe(1)
    expect(uniform({ name: 'uCa' })).toEqual(tokenColor('purple-500'))
    expect(uniform({ name: 'uCb' })).toEqual(tokenColor('magenta-500'))
    expect(uniform({ name: 'uCc' })).toEqual(tokenColor('blue-500'))
    expect(api.time).toEqual({ value: 0 })
  })
})

describe('createSignal: per frame', () => {
  it('advances the shared clock, eases the noise and spins with the pointer', () => {
    const { api, uniform, spin } = buildSignal()
    api.frame(10, { nx: 0.2, ny: -0.4, listen: () => undefined })
    expect(api.time.value).toBe(10)
    expect(uniform({ name: 'uTime' })).toBe(10)
    expect(uniform({ name: 'uAmp' })).toBe(0.2)
    expect(spin.rotation.y).toBeCloseTo(10 * 0.16 + 0.2 * 0.5)
    expect(spin.rotation.x).toBeCloseTo(-0.4 * 0.3)
  })

  it('keeps point sizes the same on screen when the pixel ratio changes', () => {
    const { api, uniform } = buildSignal({ pixelRatio: 1 })
    expect(uniform({ name: 'uPx' })).toBe(20)
    api.setPixelRatio(3)
    expect(uniform({ name: 'uPx' })).toBe(60)
  })
})

describe('createSignal: theme', () => {
  it('blends normally and fades a little on the light theme, additive at full on dark', () => {
    const { api, surfMat, ptsMat, uniform } = buildSignal()
    const before = [surfMat.version, ptsMat.version]
    api.retheme(true)
    expect(surfMat.blending).toBe(THREE.NormalBlending)
    expect(ptsMat.blending).toBe(THREE.NormalBlending)
    expect(uniform({ name: 'uAlpha' })).toBe(0.75)
    expect(surfMat.version).toBeGreaterThan(before[0] ?? 0)
    expect(ptsMat.version).toBeGreaterThan(before[1] ?? 0)
    api.retheme(false)
    expect(surfMat.blending).toBe(THREE.AdditiveBlending)
    expect(ptsMat.blending).toBe(THREE.AdditiveBlending)
    expect(uniform({ name: 'uAlpha' })).toBe(1)
  })
})

describe('createSignal: lifecycle', () => {
  it('lists every object it tweens, so the caller can kill them', () => {
    const { api, group, surfMat } = buildSignal()
    api.morphTo(look({ shape: 0 }), 1)
    const ampTarget = tweens.find((t) => 'amp' in t.vars)?.target
    expect(api.tweenTargets).toHaveLength(9)
    expect(api.tweenTargets).toEqual(
      expect.arrayContaining([
        group.position,
        group.scale,
        group.rotation,
        ampTarget,
        surfMat.uniforms.uMix,
        surfMat.uniforms.uTwist,
        surfMat.uniforms.uCa?.value,
        surfMat.uniforms.uCb?.value,
        surfMat.uniforms.uCc?.value,
      ]),
    )
    for (const t of tweens) expect(api.tweenTargets).toContain(t.target)
  })

  it('disposes both materials', () => {
    const { api, surfMat, ptsMat } = buildSignal()
    const disposed: string[] = []
    surfMat.addEventListener('dispose', () => disposed.push('surface'))
    ptsMat.addEventListener('dispose', () => disposed.push('skin'))
    api.dispose()
    expect(disposed).toEqual(['surface', 'skin'])
  })
})
