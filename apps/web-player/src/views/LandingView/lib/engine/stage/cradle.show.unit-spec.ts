import * as THREE from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  appearance,
  cleanupCradle,
  mountCradle,
  tweens,
} from './cradle.fixture'

vi.mock('gsap', () => ({ gsap: { to: vi.fn(), killTweensOf: vi.fn() } }))
vi.mock('../palette', () => ({
  token: (name: string) => (name === 'neutral-400' ? '#123456' : '#654321'),
}))

afterEach(cleanupCradle)

/** The vars of the last tween started on the cradle. */
const lastTween = () => {
  const call = tweens.to().mock.lastCall
  if (!call) throw new Error('no tween was started')
  return { target: call[0], vars: call[1] }
}

describe('createCradle: show', () => {
  it('springs the cradle in from nothing', () => {
    const m = mountCradle()
    const target = appearance(m)
    target.appear = 0.7
    m.api.show(true)
    expect(m.group.visible).toBe(true)
    expect(target.appear).toBe(0)
    expect(tweens.killTweensOf()).toHaveBeenCalledWith(target)
    const { target: tweened, vars } = lastTween()
    expect(tweened).toBe(target)
    expect(vars).toMatchObject({ appear: 1, duration: 1.4, delay: 0.5 })
    expect(vars.onComplete).toBeUndefined()
  })

  it('shrinks the cradle away and hides it once the tween ends', () => {
    const m = mountCradle()
    m.api.show(true)
    m.api.show(false)
    expect(tweens.killTweensOf()).toHaveBeenCalledTimes(2)
    const { target, vars } = lastTween()
    expect(target).toBe(appearance(m))
    expect(vars).toMatchObject({ appear: 0, duration: 0.4 })
    expect(m.group.visible).toBe(true)
    vars.onComplete?.()
    expect(m.group.visible).toBe(false)
    m.api.frame(0.02)
    expect(m.toWorld).not.toHaveBeenCalled()
  })

  it('keeps a hidden cradle hidden on hide', () => {
    const m = mountCradle()
    m.api.show(false)
    expect(m.group.visible).toBe(false)
  })

  it('lays out on every frame while shown', () => {
    const m = mountCradle()
    m.api.show(true)
    m.api.frame(0.01)
    m.api.frame(0.02)
    expect(m.toWorld).toHaveBeenCalledTimes(2)
  })
})

describe('createCradle: retheme', () => {
  const base = (m: ReturnType<typeof mountCradle>) => {
    const mat = m.balls[0]?.material
    if (!(mat instanceof THREE.ShaderMaterial)) throw new Error('no shader')
    const value = mat.uniforms.uBase?.value
    if (!(value instanceof THREE.Color)) throw new Error('no colour')
    return `#${value.getHexString()}`
  }

  it('lightens the chrome on a light theme', () => {
    const m = mountCradle()
    m.api.retheme(true)
    expect(base(m)).toBe('#123456')
  })

  it('darkens it again on a dark theme', () => {
    const m = mountCradle()
    m.api.retheme(true)
    m.api.retheme(false)
    expect(base(m)).toBe('#654321')
  })
})
