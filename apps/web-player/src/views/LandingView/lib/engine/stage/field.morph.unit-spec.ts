import { gsap } from 'gsap'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FIELD_MORPH } from '../shaders'
import { buildField, makeLayout, maxDiff, morphProgress } from './field.fixture'

vi.mock('gsap', () => ({ gsap: { to: vi.fn() } }))

afterEach(() => {
  vi.clearAllMocks()
})

/** Where the shader draws every particle at morph progress `t`. */
const drawnAt = ({
  from,
  to,
  seeds,
  t,
}: {
  from: ArrayLike<number>
  to: ArrayLike<number>
  seeds: ArrayLike<number>
  t: number
}) => {
  const out = new Float32Array(from.length)
  for (let n = 0; n < out.length; n++) {
    const s = morphProgress({
      t,
      seed: seeds[Math.floor(n / 3)] ?? 0,
      ...FIELD_MORPH,
    })
    const a = from[n] ?? 0
    out[n] = a + ((to[n] ?? 0) - a) * s
  }
  return out
}

describe('createField: morphTo', () => {
  it('starts the new morph from the settled layout and heads to the new one', () => {
    const { api, attr, first } = buildField()
    const next = makeLayout({ base: 500 })
    api.morphTo(next, 1)
    expect(maxDiff({ a: attr('aFrom').array, b: first })).toBeLessThan(1e-4)
    expect(Array.from(attr('aTo').array)).toEqual(Array.from(next))
    expect(attr('aTo').array).not.toBe(next)
  })

  it('flags both morph ends for re-upload and restarts progress', () => {
    const { api, attr, material } = buildField()
    const fromVersion = attr('aFrom').version
    const toVersion = attr('aTo').version
    api.morphTo(makeLayout({ base: 500 }), 1)
    expect(attr('aFrom').version).toBeGreaterThan(fromVersion)
    expect(attr('aTo').version).toBeGreaterThan(toVersion)
    expect(material.uniforms.uT?.value).toBe(0)
  })

  it('tweens progress to 1 over a quarter longer than the scene change', () => {
    const { api, material } = buildField()
    api.morphTo(makeLayout({ base: 500 }), 2)
    expect(gsap.to).toHaveBeenCalledWith(material.uniforms.uT, {
      value: 1,
      duration: 2.5,
      ease: 'power2.inOut',
      overwrite: true,
    })
  })

  it('freezes particles where they are drawn when interrupted mid-morph', () => {
    const { api, attr, material, first } = buildField()
    const a = makeLayout({ base: 500 })
    api.morphTo(a, 1)
    const uT = material.uniforms.uT
    if (!uT) throw new Error('no uT uniform')
    uT.value = 0.5
    const expected = drawnAt({
      from: first,
      to: a,
      seeds: attr('aSeed').array,
      t: 0.5,
    })
    const b = makeLayout({ base: -300 })
    api.morphTo(b, 1)
    expect(maxDiff({ a: attr('aFrom').array, b: expected })).toBeLessThan(1e-2)
    expect(Array.from(attr('aTo').array)).toEqual(Array.from(b))
  })

  it('keeps particles at the start when interrupted before they moved', () => {
    const { api, attr, first } = buildField()
    api.morphTo(makeLayout({ base: 500 }), 1)
    api.morphTo(makeLayout({ base: -300 }), 1)
    expect(maxDiff({ a: attr('aFrom').array, b: first })).toBeLessThan(1e-4)
  })

  it('reuses no caller buffer, so a later morph cannot corrupt the layout passed in', () => {
    const { api, material } = buildField()
    const a = makeLayout({ base: 500 })
    const copy = a.slice()
    api.morphTo(a, 1)
    const uT = material.uniforms.uT
    if (!uT) throw new Error('no uT uniform')
    uT.value = 0.5
    api.morphTo(makeLayout({ base: -300 }), 1)
    expect(Array.from(a)).toEqual(Array.from(copy))
  })
})
