import * as THREE from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PARTNER_MARKS } from '../marks'
import {
  type Built,
  buildPartners,
  cleanupPartners,
  FakeResizeObserver,
  HEX,
  recorders,
} from './partners.fixture'

vi.mock('gsap', () => ({ gsap: { to: vi.fn(), killTweensOf: vi.fn() } }))
vi.mock('../physics')

afterEach(cleanupPartners)

const hex = (c: THREE.Color) => `#${c.getHexString()}`

const opsOf = (mesh: Built['balls'][number]) => {
  const map = mesh.material.map
  const canvas: unknown = map?.image
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error('no mark canvas')
  return { canvas, map, ops: recorders.get(canvas)?.ops ?? [] }
}

describe('createPartners: lights', () => {
  it('lights the spheres with a sky, a key from the upper left and a magenta rim below right', () => {
    const { scene, api } = buildPartners()
    const hemi = scene.children.find((c) => c instanceof THREE.HemisphereLight)
    const key = scene.children.find((c) => c instanceof THREE.DirectionalLight)
    const rim = scene.children.find((c) => c instanceof THREE.PointLight)
    if (!hemi || !key || !rim) throw new Error('a light is missing')
    expect(hex(hemi.color)).toBe(HEX.white)
    expect(hex(hemi.groundColor)).toBe(HEX['purple-900'])
    expect(hemi.intensity).toBe(0.95)
    expect(key.intensity).toBe(1.05)
    expect(key.position.toArray()).toEqual([-3, 4, 6])
    expect(hex(rim.color)).toBe(HEX['magenta-500'])
    expect(rim.position.toArray()).toEqual([5, -3, 4])
    api.retheme(true)
    expect(hemi.intensity).toBe(1.15)
    api.retheme(false)
    expect(hemi.intensity).toBe(0.95)
  })
})

describe('createPartners: the mark textures', () => {
  it('paints each mark twice, as a ringed label on its own background', () => {
    const { balls } = buildPartners({ font: 'Unbounded' })
    const first = balls[0]
    if (!first) throw new Error('no ball')
    const { canvas, map, ops } = opsOf(first)
    expect([canvas.width, canvas.height]).toEqual([512, 256])
    expect(map?.anisotropy).toBe(4)
    const text = `#ffffff 700 34px Unbounded center middle`
    expect(ops).toEqual([
      `fillRect(0,0,512,256) ${HEX['purple-500']}`,
      'beginPath',
      'arc(128,128,74,0,6.2832)',
      `stroke ${HEX.white} 6`,
      `fillText(ON AIR,128,130) ${text}`,
      'beginPath',
      'arc(384,128,74,0,6.2832)',
      `stroke ${HEX.white} 6`,
      `fillText(ON AIR,384,130) ${text}`,
    ])
  })

  it('draws labels of up to four letters larger, in sans-serif without a display font', () => {
    const { balls } = buildPartners()
    const fontOf = (i: number) => {
      const ball = balls[i]
      if (!ball) throw new Error('no ball')
      const line = opsOf(ball).ops.find((o) => o.startsWith('fillText')) ?? ''
      return line.match(/(700 \d+px \S*) center/)?.[1]
    }
    const labels = PARTNER_MARKS.map((m) => m.label)
    expect(labels[1]).toBe('LABEL')
    expect(fontOf(1)).toBe('700 34px sans-serif')
    expect(labels[4]).toBe('LIVE')
    expect(fontOf(4)).toBe('700 48px sans-serif')
    expect(labels[5]).toBe('FM')
    expect(fontOf(5)).toBe('700 48px sans-serif')
  })

  it('still builds blank textures when the canvas has no 2D context', () => {
    const { balls } = buildPartners({ canvas: false })
    expect(balls).toHaveLength(30)
    const first = balls[0]
    if (!first) throw new Error('no ball')
    expect(opsOf(first).ops).toEqual([])
  })
})

describe('createPartners: the spheres', () => {
  it('adds a hidden group of 30 spheres cycling through the ten marks', () => {
    const { scene, group, balls, ballGeo } = buildPartners()
    expect(group.parent).toBe(scene)
    expect(group.visible).toBe(false)
    expect(balls).toHaveLength(30)
    const mats = new Set(balls.map((b) => b.material))
    expect(mats.size).toBe(PARTNER_MARKS.length)
    balls.forEach((b, i) => {
      expect(b.geometry).toBe(ballGeo)
      expect(b.material).toBeInstanceOf(THREE.MeshPhysicalMaterial)
      expect(b.material).toBe(balls[i % 10]?.material)
    })
    const labels = balls.slice(0, 10).map((b) => {
      const line = opsOf(b).ops.find((o) => o.startsWith('fillText')) ?? ''
      return line.slice('fillText('.length).split(',')[0]
    })
    expect(labels).toEqual(PARTNER_MARKS.map((m) => m.label))
  })

  it('gives the rubber a glossy clear coat', () => {
    const { balls } = buildPartners()
    const m = balls[0]?.material
    expect(m?.roughness).toBe(0.34)
    expect(m?.metalness).toBe(0)
    expect(m?.clearcoat).toBe(1)
    expect(m?.clearcoatRoughness).toBe(0.12)
  })

  it('sizes the spheres between 0.55 and 1 and spins them up to 6 rad', () => {
    const { balls } = buildPartners()
    const radii = balls.map((b) => b.scale.x)
    for (const b of balls) {
      expect(b.scale.y).toBe(b.scale.x)
      expect(b.scale.x).toBeGreaterThanOrEqual(0.55)
      expect(b.scale.x).toBeLessThanOrEqual(1)
      expect(b.rotation.z).toBe(0)
      for (const a of [b.rotation.x, b.rotation.y]) {
        expect(a).toBeGreaterThanOrEqual(0)
        expect(a).toBeLessThan(6)
      }
    }
    expect(Math.max(...radii) - Math.min(...radii)).toBeGreaterThan(0.3)
    expect(Math.max(...balls.map((b) => b.rotation.x))).toBeGreaterThan(4)
    expect(Math.max(...balls.map((b) => b.rotation.y))).toBeGreaterThan(4)
  })

  it('starts unshown and unheld, at unit size', () => {
    const { pz, api } = buildPartners()
    expect(api.tweenTargets).toEqual([pz])
    expect(pz).toEqual({ unit: 1, appear: 0, pointer: null, grab: null })
  })
})

describe('createPartners: dispose', () => {
  it('stops watching the zone and frees every material and texture', () => {
    const { api, balls, zone, wrap } = buildPartners()
    const watch = FakeResizeObserver.last
    expect(watch?.observed).toEqual([zone, wrap])
    const freed: unknown[] = []
    const mats = [...new Set(balls.map((b) => b.material))]
    for (const m of mats) {
      m.addEventListener('dispose', () => freed.push(m))
      m.map?.addEventListener('dispose', () => freed.push(m.map))
    }
    api.dispose()
    expect(watch?.disconnected).toBe(true)
    expect(freed).toHaveLength(20)
    expect(new Set(freed).size).toBe(20)
  })
})
