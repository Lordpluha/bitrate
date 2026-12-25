import * as THREE from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { rnd } from '../context'
import { FIELD_COUNT } from '../layouts'
import { FIELD_FRAG, FIELD_VERT } from '../shaders'
import { buildField, TOKEN_COLORS } from './field.fixture'

vi.mock('gsap', () => ({ gsap: { to: vi.fn() } }))
beforeEach(() => {
  vi.spyOn(window, 'getComputedStyle').mockImplementation(
    () =>
      ({
        getPropertyValue: (prop: string) =>
          Object.entries(TOKEN_COLORS).find(
            ([name]) => `--color-${name}` === prop,
          )?.[1] ?? '',
      }) as CSSStyleDeclaration,
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('createField: what it adds to the scene', () => {
  it('adds one always-drawn points object to the scene', () => {
    const { scene, points } = buildField()
    expect(scene.children).toContain(points)
    expect(points.frustumCulled).toBe(false)
  })

  it('sizes the position buffer for every particle', () => {
    const { attr } = buildField()
    expect(attr('position').array).toHaveLength(FIELD_COUNT * 3)
    expect(attr('position').itemSize).toBe(3)
  })

  it('starts both morph ends at private copies of the first layout', () => {
    const { attr, first } = buildField()
    const from = attr('aFrom')
    const to = attr('aTo')
    expect(Array.from(from.array)).toEqual(Array.from(first))
    expect(Array.from(to.array)).toEqual(Array.from(first))
    expect(from.array).not.toBe(first)
    expect(to.array).not.toBe(first)
    expect(from.array).not.toBe(to.array)
  })

  it('gives every particle its own deterministic seed', () => {
    const seeds = buildField().attr('aSeed')
    expect(seeds.itemSize).toBe(1)
    expect(seeds.array).toHaveLength(FIELD_COUNT)
    expect(seeds.array[0]).toBeCloseTo(rnd(0, 22), 5)
    expect(seeds.array[7]).toBeCloseTo(rnd(7, 22), 5)
    expect(seeds.array[FIELD_COUNT - 1]).toBeCloseTo(
      rnd(FIELD_COUNT - 1, 22),
      5,
    )
  })
})

describe('createField: material', () => {
  it('draws additively without writing depth, with the field shaders', () => {
    const { material } = buildField()
    expect(material.transparent).toBe(true)
    expect(material.depthWrite).toBe(false)
    expect(material.blending).toBe(THREE.AdditiveBlending)
    expect(material.vertexShader).toBe(FIELD_VERT)
    expect(material.fragmentShader).toBe(FIELD_FRAG)
  })

  it('starts settled, on the shared clock, with point size scaled by pixel ratio', () => {
    const { material, time } = buildField({ pixelRatio: 2 })
    const u = material.uniforms
    expect(u.uT?.value).toBe(1)
    expect(u.uTime).toBe(time)
    expect(u.uSize?.value).toBe(64)
  })

  it('colours the field purple-400 to magenta-500', () => {
    const u = buildField().material.uniforms
    expect(u.uCol?.value).toBeInstanceOf(THREE.Color)
    expect(u.uCol?.value.getHexString()).toBe('112233')
    expect(u.uCol2?.value.getHexString()).toBe('778899')
  })

  it('starts with a unit board and view', () => {
    const u = buildField().material.uniforms
    expect(u.uBoard?.value).toEqual(new THREE.Vector4(0, 0, 1, 0.01))
    expect(u.uView?.value).toEqual(new THREE.Vector2(1, 1))
  })
})

describe('createField: controls', () => {
  it('maps the board and view into the shader', () => {
    const { api, material } = buildField()
    api.fit({ ox: 10, oy: 20, s: 0.5, k: 0.02 }, 800, 600)
    expect(material.uniforms.uBoard?.value).toEqual(
      new THREE.Vector4(10, 20, 0.5, 0.02),
    )
    expect(material.uniforms.uView?.value).toEqual(new THREE.Vector2(800, 600))
  })

  it('rescales point size when the pixel ratio changes', () => {
    const { api, material } = buildField({ pixelRatio: 1 })
    api.setPixelRatio(3)
    expect(material.uniforms.uSize?.value).toBe(96)
  })

  it('switches to normal blending and purple-500 on a light theme', () => {
    const { api, material } = buildField()
    const version = material.version
    api.retheme(true)
    expect(material.blending).toBe(THREE.NormalBlending)
    expect(material.version).toBeGreaterThan(version)
    expect(material.uniforms.uCol?.value.getHexString()).toBe('445566')
  })

  it('goes back to additive blending and purple-400 on a dark theme', () => {
    const { api, material } = buildField()
    api.retheme(true)
    const version = material.version
    api.retheme(false)
    expect(material.blending).toBe(THREE.AdditiveBlending)
    expect(material.version).toBeGreaterThan(version)
    expect(material.uniforms.uCol?.value.getHexString()).toBe('112233')
  })

  it('exposes the morph progress uniform as its tween target', () => {
    const { api, material } = buildField()
    expect(api.tweenTargets).toEqual([material.uniforms.uT])
    expect(api.tweenTargets[0]).toBe(material.uniforms.uT)
  })

  it('releases its material on dispose', () => {
    const { api, material } = buildField()
    const onDispose = vi.fn()
    material.addEventListener('dispose', onDispose)
    api.dispose()
    expect(onDispose).toHaveBeenCalledTimes(1)
  })
})
