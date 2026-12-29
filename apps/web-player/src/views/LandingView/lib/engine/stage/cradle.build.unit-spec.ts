import * as THREE from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CRADLE } from '../cradlePhysics'
import { CHROME_FRAG, CHROME_VERT } from '../shaders'
import {
  cleanupCradle,
  HEX,
  lastObserver,
  mountCradle,
  SLOT_BOX,
  WORLD,
} from './cradle.fixture'

vi.mock('gsap', () => ({ gsap: { to: vi.fn(), killTweensOf: vi.fn() } }))

afterEach(cleanupCradle)

const hex = (c: unknown) =>
  c instanceof THREE.Color ? `#${c.getHexString()}` : c

describe('createCradle: the rig it builds', () => {
  it('adds one hidden group holding the tilted, yawed rig', () => {
    const m = mountCradle()
    expect(m.scene.children).toEqual([m.group])
    expect(m.group.visible).toBe(false)
    expect(m.rig.parent).toBe(m.group)
    expect(m.rig.rotation.x).toBeCloseTo(0.18, 10)
    expect(m.rig.rotation.y).toBeCloseTo(-0.42, 10)
    expect(m.rig.rotation.z).toBe(0)
  })

  it('hangs five chrome balls on the shared sphere', () => {
    const m = mountCradle()
    expect(m.balls).toHaveLength(5)
    for (const ball of m.balls) {
      expect(ball.parent).toBe(m.rig)
      const mat = ball.material
      if (!(mat instanceof THREE.ShaderMaterial)) throw new Error('no shader')
      expect(mat.vertexShader).toBe(CHROME_VERT)
      expect(mat.fragmentShader).toBe(CHROME_FRAG)
      expect(hex(mat.uniforms.uBase?.value)).toBe(HEX['neutral-700'])
      expect(hex(mat.uniforms.uAccent?.value)).toBe(HEX.white)
      expect(hex(mat.uniforms.uTint?.value)).toBe(HEX['purple-400'])
    }
  })

  it('gives every ball two see-through strings of two points', () => {
    const m = mountCradle()
    expect(m.strings).toHaveLength(10)
    for (const line of m.strings) {
      expect(line.parent).toBe(m.rig)
      expect(line.geometry.getAttribute('position').count).toBe(2)
      const mat = line.material
      if (!(mat instanceof THREE.LineBasicMaterial)) throw new Error('no line')
      expect(mat.transparent).toBe(true)
      expect(mat.opacity).toBe(0.6)
      expect(hex(mat.color)).toBe(HEX['neutral-400'])
    }
  })

  it('lays two crossbars across the row, front and back', () => {
    const m = mountCradle()
    expect(m.bars).toHaveLength(2)
    expect(m.bars.map((b) => b.position.z)).toEqual([-0.9, 0.9])
    for (const bar of m.bars) {
      expect(bar.parent).toBe(m.rig)
      expect(bar.rotation.z).toBeCloseTo(Math.PI / 2, 10)
      const g = bar.geometry
      if (!(g instanceof THREE.CylinderGeometry)) throw new Error('no bar')
      expect(g.parameters.height).toBeCloseTo(CRADLE.gap * 5 + 1, 10)
    }
  })
})

describe('createCradle: slot measuring', () => {
  it('watches the slot and its parent', () => {
    const m = mountCradle()
    expect(lastObserver().observed).toEqual([m.slot, m.holder])
  })

  it('watches only the slot when it has no parent', () => {
    const m = mountCradle({ parent: false })
    expect(lastObserver().observed).toEqual([m.slot])
  })

  it('places the cradle under the top centre of the slot', () => {
    const m = mountCradle()
    m.api.show(true)
    m.api.frame(0)
    expect(m.toWorld).toHaveBeenLastCalledWith(
      SLOT_BOX.left + SLOT_BOX.width / 2,
      SLOT_BOX.top + 8,
    )
    expect(m.group.position.toArray()).toEqual([WORLD.x, WORLD.y, 1.2])
  })

  it('re-reads the slot when the observer reports a resize', () => {
    const m = mountCradle()
    m.box.mockReturnValue(new DOMRect(10, 20, 300, 200))
    m.api.show(true)
    m.api.frame(0)
    expect(m.toWorld).toHaveBeenLastCalledWith(
      SLOT_BOX.left + SLOT_BOX.width / 2,
      SLOT_BOX.top + 8,
    )
    lastObserver().callback()
    m.api.frame(0)
    expect(m.toWorld).toHaveBeenLastCalledWith(160, 28)
  })

  it('re-reads the slot on demand', () => {
    const m = mountCradle()
    m.box.mockReturnValue(new DOMRect(0, 0, 300, 200))
    m.api.measure()
    m.api.show(true)
    m.api.frame(0)
    expect(m.toWorld).toHaveBeenLastCalledWith(150, 8)
  })
})

describe('createCradle: dispose', () => {
  it('stops watching the slot and frees both materials', () => {
    const m = mountCradle()
    const freed = vi.fn<(name: string) => void>()
    const ball = m.balls[0]
    const line = m.strings[0]
    if (!ball || !line) throw new Error('no parts')
    const chrome = ball.material
    const string = line.material
    if (Array.isArray(chrome) || Array.isArray(string)) throw new Error('multi')
    chrome.addEventListener('dispose', () => freed('chrome'))
    string.addEventListener('dispose', () => freed('string'))
    m.api.dispose()
    expect(lastObserver().disconnected).toBe(true)
    expect(freed).toHaveBeenCalledWith('chrome')
    expect(freed).toHaveBeenCalledWith('string')
  })
})
